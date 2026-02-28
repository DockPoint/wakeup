use std::net::UdpSocket;
use std::process::Command;
use std::time::Instant;
use std::io::Write;
use serde::{Deserialize, Serialize};
use tauri::Manager;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Device {
    pub id: String,
    pub name: String,
    pub mac: String,
    pub ip: String,
}

#[derive(Debug, Serialize)]
pub struct PingResult {
    pub online: bool,
    pub latency_ms: Option<u64>,
}

fn build_magic_packet(mac: &str) -> Result<Vec<u8>, String> {
    let hex: String = mac.chars().filter(|c| c.is_ascii_hexdigit()).collect();
    if hex.len() != 12 {
        return Err(format!("Invalid MAC address: {}", mac));
    }
    let mac_bytes: Vec<u8> = (0..6)
        .map(|i| u8::from_str_radix(&hex[i * 2..i * 2 + 2], 16).unwrap())
        .collect();
    let mut packet = vec![0xffu8; 6];
    for _ in 0..16 {
        packet.extend_from_slice(&mac_bytes);
    }
    Ok(packet)
}

#[tauri::command]
pub fn wake_device(mac: String, ip: String) -> Result<(), String> {
    let packet = build_magic_packet(&mac)?;
    let parts: Vec<&str> = ip.split('.').collect();
    if parts.len() != 4 {
        return Err(format!("Invalid IP: {}", ip));
    }
    let broadcast = format!("{}.{}.{}.255", parts[0], parts[1], parts[2]);
    let socket = UdpSocket::bind("0.0.0.0:0").map_err(|e| e.to_string())?;
    socket.set_broadcast(true).map_err(|e| e.to_string())?;
    socket.send_to(&packet, format!("{}:9", broadcast)).map_err(|e| e.to_string())?;
    Ok(())
}

// Send WOL via proxy server using the original VB6 protocol:
// TCP connect to host:port, send "INFO<MAC>" (no separators), then "QUIT"
#[tauri::command]
pub async fn wake_via_proxy(mac: String, proxy: String) -> Result<(), String> {
    let mac_clean = mac.replace([':', '-', '.'], "").to_uppercase();
    if mac_clean.len() != 12 {
        return Err(format!("Invalid MAC address: {}", mac));
    }

    let proxy_addr = if proxy.contains(':') {
        proxy.clone()
    } else {
        format!("{}:1001", proxy)
    };

    tokio::task::spawn_blocking(move || {
        use std::net::{TcpStream, SocketAddr};
        use std::time::Duration;

        let remote_addr: SocketAddr = proxy_addr.parse()
            .map_err(|e| format!("Invalid proxy address {}: {}", proxy_addr, e))?;

        // Try to bind local port 1002 (matching original VB6 protocol: LocalPort=1002)
        // Fall back to any available port if 1002 is in use
        let socket = socket2::Socket::new(
            socket2::Domain::IPV4,
            socket2::Type::STREAM,
            None,
        ).map_err(|e| e.to_string())?;
        socket.set_reuse_address(true).map_err(|e| e.to_string())?;
        let local_addr: SocketAddr = "0.0.0.0:1002".parse().unwrap();
        let _ = socket.bind(&local_addr.into()); // ignore error, fall back to random port
        socket.connect(&remote_addr.into())
            .map_err(|e| format!("Cannot connect to proxy {}: {}", proxy_addr, e))?;

        let mut stream: TcpStream = socket.into();
        stream.set_write_timeout(Some(Duration::from_secs(5)))
            .map_err(|e| e.to_string())?;

        // Original protocol: send "INFO" + 12-char MAC (no separators)
        stream.write_all(format!("INFO{}", mac_clean).as_bytes())
            .map_err(|e| format!("Send failed: {}", e))?;

        // Wait for server to process, then send QUIT (matches VB6 Form_Unload)
        std::thread::sleep(Duration::from_millis(500));
        let _ = stream.write_all(b"QUIT");
        std::thread::sleep(Duration::from_millis(200));

        Ok::<(), String>(())
    })
    .await
    .map_err(|e| e.to_string())?
}

// Async command — runs on Tauri's thread pool, never blocks the UI thread
#[tauri::command]
pub async fn ping_device(ip: String) -> PingResult {
    let start = Instant::now();

    let result = tokio::task::spawn_blocking(move || {
        #[cfg(target_os = "windows")]
        return Command::new("ping").args(["-n", "1", "-w", "1000", &ip]).output();
        #[cfg(not(target_os = "windows"))]
        return Command::new("ping").args(["-c", "1", "-W", "1", &ip]).output();
    }).await;

    match result {
        Err(_) => PingResult { online: false, latency_ms: None },
        Ok(Err(_)) => PingResult { online: false, latency_ms: None },
        Ok(Ok(out)) if !out.status.success() => PingResult { online: false, latency_ms: None },
        Ok(Ok(out)) => {
            let stdout = String::from_utf8_lossy(&out.stdout);
            let latency = parse_latency(&stdout)
                .unwrap_or_else(|| start.elapsed().as_millis() as u64);
            PingResult { online: true, latency_ms: Some(latency) }
        }
    }
}

fn parse_latency(output: &str) -> Option<u64> {
    for pattern in &["time=", "time<", "Average = "] {
        if let Some(pos) = output.find(pattern) {
            let rest = &output[pos + pattern.len()..];
            let num: String = rest.chars()
                .take_while(|c| c.is_ascii_digit() || *c == '.')
                .collect();
            if let Ok(ms) = num.parse::<f64>() {
                return Some(ms as u64);
            }
        }
    }
    None
}

fn devices_path(app: &tauri::AppHandle) -> std::path::PathBuf {
    app.path().app_data_dir().unwrap().join("devices.json")
}

#[tauri::command]
pub fn load_devices(app: tauri::AppHandle) -> Vec<Device> {
    let path = devices_path(&app);
    std::fs::read_to_string(&path)
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

#[tauri::command]
pub fn save_devices(app: tauri::AppHandle, devices: Vec<Device>) -> Result<(), String> {
    let path = devices_path(&app);
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let json = serde_json::to_string_pretty(&devices).map_err(|e| e.to_string())?;
    std::fs::write(&path, json).map_err(|e| e.to_string())
}
