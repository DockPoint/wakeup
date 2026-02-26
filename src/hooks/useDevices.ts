import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Device } from '../types';

export function useDevices() {
  const [devices, setDevices] = useState<Device[]>([]);

  useEffect(() => {
    invoke<Device[]>('load_devices').then(setDevices).catch(() => {});
  }, []);

  const persist = (updated: Device[]) => {
    setDevices(updated);
    invoke('save_devices', { devices: updated }).catch(console.error);
  };

  const addDevice    = (d: Device)  => persist([...devices, d]);
  const updateDevice = (d: Device)  => persist(devices.map(x => x.id === d.id ? d : x));
  const deleteDevice = (id: string) => persist(devices.filter(x => x.id !== id));

  return { devices, addDevice, updateDevice, deleteDevice };
}
