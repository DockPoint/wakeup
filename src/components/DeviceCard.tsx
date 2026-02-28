import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Device, PingResult } from '../types';
import StatusDot, { Status } from './StatusDot';

interface Props {
  device: Device;
  onEdit: () => void;
  onDelete: () => void;
}

export default function DeviceCard({ device, onEdit, onDelete }: Props) {
  const [status, setStatus] = useState<Status>('idle');
  const [latency, setLatency] = useState<number | null>(null);
  const [pinging, setPinging] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleWake = async () => {
    setStatus('waking');
    setLatency(null);
    try {
      if (device.proxy) {
        await invoke('wake_via_proxy', { mac: device.mac, proxy: device.proxy });
      } else {
        await invoke('wake_device', { mac: device.mac, ip: device.ip });
      }
      setTimeout(async () => {
        const result = await invoke<PingResult>('ping_device', { ip: device.ip });
        setStatus(result.online ? 'online' : 'offline');
        setLatency(result.latency_ms ?? null);
      }, 5000);
    } catch {
      setStatus('offline');
    }
  };

  const handlePing = async () => {
    if (pinging) return;
    setPinging(true);
    try {
      const result = await invoke<PingResult>('ping_device', { ip: device.ip });
      setStatus(result.online ? 'online' : 'offline');
      setLatency(result.latency_ms ?? null);
    } finally {
      setPinging(false);
    }
  };

  return (
    <div className="device-card">
      <div className="card-header">
        <StatusDot status={status} />
        <span className="device-name">{device.name}</span>
        <div className="card-actions">
          {confirmDelete ? (
            <div className="confirm-delete">
              <span>确认删除?</span>
              <button className="icon-btn danger" onClick={onDelete}>是</button>
              <button className="icon-btn" onClick={() => setConfirmDelete(false)}>否</button>
            </div>
          ) : (
            <>
              <button className="icon-btn" onClick={onEdit} title="编辑">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button className="icon-btn danger" onClick={() => setConfirmDelete(true)} title="删除">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                  <path d="M10 11v6M14 11v6"/>
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                </svg>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="card-meta">
        <div className="meta-row">
          <span className="meta-label">MAC</span>
          <span className="meta-value">{device.mac}</span>
        </div>
        <div className="meta-row">
          <span className="meta-label">IP</span>
          <span className="meta-value">
            {device.ip}
            {latency !== null && (
              <span className={`latency ${status}`}>{latency}ms</span>
            )}
          </span>
        </div>
        {device.proxy && (
          <div className="meta-row">
            <span className="meta-label">代理</span>
            <span className="meta-value proxy-value">{device.proxy}</span>
          </div>
        )}
      </div>

      <div className="card-footer">
        <button className="btn-wake" onClick={handleWake} disabled={status === 'waking'}>
          {status === 'waking' ? (
            <><span className="spinner" />发送中...</>
          ) : (
            <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M18.36 6.64a9 9 0 1 1-12.73 0"/>
              <line x1="12" y1="2" x2="12" y2="12"/>
            </svg>唤醒</>
          )}
        </button>
        <button className="btn-ping" onClick={handlePing} disabled={pinging}>
          {pinging ? (
            <span className="spinner spinner-sm" />
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="2"/>
              <path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>
            </svg>
          )}
          Ping
        </button>
      </div>
    </div>
  );
}
