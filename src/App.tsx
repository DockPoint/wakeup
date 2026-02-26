import { useState } from 'react';
import { useDevices } from './hooks/useDevices';
import DeviceCard from './components/DeviceCard';
import DeviceModal from './components/DeviceModal';
import { Device } from './types';
import './App.css';

export default function App() {
  const { devices, addDevice, updateDevice, deleteDevice } = useDevices();
  const [editing, setEditing] = useState<Device | null | 'new'>(null);

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <div className="logo">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18.36 6.64a9 9 0 1 1-12.73 0"/>
              <line x1="12" y1="2" x2="12" y2="12"/>
            </svg>
          </div>
          <h1>WakeUp</h1>
          <span className="device-count">{devices.length} 台设备</span>
        </div>
        <button className="btn-primary" onClick={() => setEditing('new')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          添加设备
        </button>
      </header>

      <main className="main">
        {devices.length === 0 ? (
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="2" y="3" width="20" height="14" rx="2"/>
              <line x1="8" y1="21" x2="16" y2="21"/>
              <line x1="12" y1="17" x2="12" y2="21"/>
            </svg>
            <p>还没有设备</p>
            <span>点击「添加设备」开始管理你的远程设备</span>
            <button className="btn-primary" onClick={() => setEditing('new')}>添加第一台设备</button>
          </div>
        ) : (
          <div className="device-grid">
            {devices.map(d => (
              <DeviceCard key={d.id} device={d}
                onEdit={() => setEditing(d)}
                onDelete={() => deleteDevice(d.id)} />
            ))}
          </div>
        )}
      </main>

      {editing !== null && (
        <DeviceModal
          device={editing === 'new' ? null : editing}
          onSave={(d) => { editing === 'new' ? addDevice(d) : updateDevice(d); setEditing(null); }}
          onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
