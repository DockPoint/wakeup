mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::wake_device,
            commands::wake_via_proxy,
            commands::ping_device,
            commands::load_devices,
            commands::save_devices,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
