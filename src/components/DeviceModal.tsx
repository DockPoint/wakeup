import { useState } from 'react';
import { Device } from '../types';

interface Props {
  device: Device | null;
  onSave: (device: Device) => void;
  onClose: () => void;
}

function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function formatMac(value: string): string {
  const hex = value.replace(/[^0-9a-fA-F]/g, '').slice(0, 12);
  return hex.match(/.{1,2}/g)?.join(':') ?? hex;
}

export default function DeviceModal({ device, onSave, onClose }: Props) {
  const [name, setName] = useState(device?.name ?? '');
  const [mac, setMac] = useState(device?.mac ?? '');
  const [ip, setIp] = useState(device?.ip ?? '');
  const [proxy, setProxy] = useState(device?.proxy ?? '');
  const [error, setError] = useState('');

  const validate = (): string => {
    if (!name.trim()) return '请输入设备名称';
    if (mac.replace(/:/g, '').length !== 12) return 'MAC 地址格式不正确（需要 12 位十六进制）';
    const parts = ip.split('.');
    if (parts.length !== 4 || parts.some(p => isNaN(Number(p)) || Number(p) > 255))
      return 'IP 地址格式不正确';
    return '';
  };

  const handleSave = () => {
    const err = validate();
    if (err) { setError(err); return; }
    onSave({ id: device?.id ?? generateId(), name: name.trim(), mac: mac.toUpperCase(), ip: ip.trim(), proxy: proxy.trim() || undefined });
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') onClose(); }}>
        <div className="modal-header">
          <h2>{device ? '编辑设备' : '添加设备'}</h2>
          <button className="icon-btn" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="form-group">
          <label>设备名称</label>
          <input autoFocus type="text" placeholder="例如：办公室电脑" value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="form-group">
          <label>MAC 地址</label>
          <input type="text" placeholder="AA:BB:CC:DD:EE:FF" value={mac}
            onChange={e => setMac(formatMac(e.target.value))} className="monospace" />
        </div>
        <div className="form-group">
          <label>IP 地址</label>
          <input type="text" placeholder="192.168.1.100" value={ip}
            onChange={e => setIp(e.target.value)} className="monospace" />
          <span className="form-hint">广播地址将自动计算为 x.x.x.255</span>
        </div>
        <div className="form-group">
          <label>代理服务器 <span className="form-optional">（可选）</span></label>
          <input type="text" placeholder="192.168.105.11 或 192.168.105.11:1001" value={proxy}
            onChange={e => setProxy(e.target.value)} className="monospace" />
          <span className="form-hint">跨网段唤醒时填写，默认端口 1001</span>
        </div>

        {error && <div className="form-error">{error}</div>}

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>取消</button>
          <button className="btn-primary" onClick={handleSave}>{device ? '保存' : '添加'}</button>
        </div>
      </div>
    </div>
  );
}
