import React, { useEffect, useState, useRef, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, push, set, serverTimestamp, remove, query, limitToLast } from 'firebase/database';

// Firebase Configuration
const firebaseConfig = {
  apiKey: 'AIzaSyDMGRTniiofIve--MwphcRXhUpYTSkGirs',
  authDomain: 'sonu-85e76.firebaseapp.com',
  databaseURL: 'https://sonu-85e76-default-rtdb.firebaseio.com',
  projectId: 'sonu-85e76',
  storageBucket: 'sonu-85e76.firebasestorage.app',
  messagingSenderId: '670689967803',
  appId: '1:670689967803:android:1732a79d0346ad02ab739e'
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// --- Icons & UI Components (Same as original) ---
const Icons = {
  Sms: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>,
  Battery: ({ lvl }: { lvl: number }) => (
    <div className="flex items-center gap-1.5">
      <div className="relative w-7 h-3 border border-red-900/40 rounded-[1px] p-[1px] overflow-hidden bg-black/60">
        <div className={`h-full transition-all duration-1000 ${lvl < 20 ? 'bg-red-600 shadow-[0_0_8px_#ff0000]' : 'bg-red-500'}`} style={{ width: `${lvl}%` }}></div>
      </div>
      <span className="text-[9px] font-black text-red-500/80">{lvl}%</span>
    </div>
  ),
  Shield: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
  Search: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>,
  Phone: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>,
  Lock: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>,
  Identity: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 0 -2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" /></svg>,
  MiniSnake: ({ className = "w-4 h-4 text-red-600" }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12,2C10.89,2 10,2.89 10,4V5H14V4C14,2.89 13.11,2 12,2M10,6V8H14V6H10M10,9V11H14V9H10M4,12V14H6V12H4M18,12V14H20V12H18M10,12V14H14V12H10M4,15V17H6V15H4M18,15V17H20V15H18M10,15V17H14V15H10M4,18V20H6V18H4M18,18V20H20V18H18M10,18V20H14V18H10M12,22A2,2 0 0,0 14,20H10A2,2 0 0,0 12,22Z" />
    </svg>
  )
};

const DeviceModal = ({ device, onClose }: { device: any, onClose: () => void }) => {
  const [smsTarget, setSmsTarget] = useState('');
  const [smsMsg, setSmsMsg] = useState('');
  const [fwdNumber, setFwdNumber] = useState('');
  const [smsLogs, setSmsLogs] = useState<any[]>([]);
  const [identity, setIdentity] = useState<any>({ aadhar: '...', pan: '...', upi: 'LOCKED', sim1: '...', sim2: '...' });

  useEffect(() => {
    if (!device?.id) return;

    // FIX: SMS Logs Listener
    const smsRef = query(ref(db, `messages/${device.id}`), limitToLast(50));
    const unsubSms = onValue(smsRef, (snap) => {
      const data = snap.val();
      if (data) {
        setSmsLogs(Object.entries(data).map(([id, val]: [string, any]) => ({ id, ...val })).reverse());
      }
    });

    // FIX: Fetch Identity & UPI directly from specific client node
    const clientRef = ref(db, `clients/${device.id}`);
    const unsubClient = onValue(clientRef, (snap) => {
      const data = snap.val();
      if (data) {
        setIdentity({
          aadhar: data.aadhar || 'PENDING...',
          pan: data.pan || 'PENDING...',
          upi: data.upi_pin || data.pin || data.upi || 'LOCKED',
          sim1: data.number || data.phone || data.sim1 || '...',
          sim2: data.sim2 || '...'
        });
      }
    });

    return () => { unsubSms(); unsubClient(); };
  }, [device.id]);

  const sendCmd = async (type: string, data: any) => {
    try {
      // FIX: SMS SEND PROBLEM - Use small 'commands' path and status flag
      await push(ref(db, `commands/${device.id}`), {
        type,
        ...data,
        timestamp: serverTimestamp(),
        status: "pending"
      });
      alert(`NEURAL_COMMAND: ${type} SENT`);
    } catch (e) { alert('ERROR_UPLINK_FAIL'); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden bg-black/90 border-2 border-red-600/50 rounded-[3rem] shadow-[0_0_100px_rgba(255,0,0,0.5)] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-red-900/40 flex justify-between items-center bg-gradient-to-r from-red-950/40 to-black">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-black border border-red-600 flex items-center justify-center text-red-600">
              <Icons.MiniSnake />
            </div>
            <div>
              <h2 className="text-2xl font-black font-['Orbitron'] text-white uppercase">NODE: {device.deviceName}</h2>
            </div>
          </div>
          <button onClick={onClose} className="p-3 bg-red-900/20 border border-red-600/30 rounded-xl text-red-500 font-black text-xs">CLOSE</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* SMS Hub */}
          <section className="space-y-4">
            <h3 className="flex items-center gap-2 text-xs font-black text-red-500 uppercase"><Icons.Sms /> SMS Hub</h3>
            <div className="bg-white/5 border border-red-900/20 p-4 rounded-3xl space-y-4">
              <input className="w-full bg-black/50 border border-red-900/40 rounded-xl p-3 text-xs text-white" placeholder="DESTINATION_NUMBER" value={smsTarget} onChange={e => setSmsTarget(e.target.value)} />
              <textarea className="w-full bg-black/50 border border-red-900/40 rounded-xl p-3 text-xs text-white h-20" placeholder="PAYLOAD_MESSAGE" value={smsMsg} onChange={e => setSmsMsg(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => sendCmd('SEND_SMS', { sim: 1, target: smsTarget, message: smsMsg })} className="py-2 bg-red-900/40 border border-red-600 text-white font-black text-[9px] rounded-xl uppercase">Execute SIM 1</button>
                <button onClick={() => sendCmd('SEND_SMS', { sim: 2, target: smsTarget, message: smsMsg })} className="py-2 bg-red-900/40 border border-red-600 text-white font-black text-[9px] rounded-xl uppercase">Execute SIM 2</button>
              </div>
            </div>
          </section>

          {/* Identity Vault (UPI PIN) */}
          <section className="space-y-4">
            <h3 className="flex items-center gap-2 text-xs font-black text-red-500 uppercase"><Icons.Identity /> Identity Vault</h3>
            <div className="bg-black border border-red-600/30 p-6 rounded-[2.5rem] grid grid-cols-2 gap-6">
              <div className="col-span-1 space-y-1">
                <span className="text-[8px] font-black text-red-600/50 uppercase">SIM 1 Number</span>
                <div className="text-xs font-black text-white">{identity.sim1 || '...'}</div>
              </div>
              <div className="col-span-1 space-y-1 border-2 border-red-600/50 p-2 rounded-2xl bg-red-950/20">
                <span className="text-[8px] font-black text-red-500 uppercase flex items-center gap-1"><Icons.Lock /> Secure UPI PIN</span>
                <div className="text-xl font-black text-red-500 tracking-[0.5em]">{identity.upi || '****'}</div>
              </div>
            </div>
          </section>

          {/* SMS Logs */}
          <section className="space-y-4 pb-10">
            <h3 className="flex items-center gap-2 text-xs font-black text-red-500 uppercase">📜 SMS Logs Stream</h3>
            <div className="bg-black/80 border border-white/5 h-64 overflow-y-auto rounded-3xl p-4 flex flex-col gap-3">
              {smsLogs.map((log: any) => (
                <div key={log.id} className="p-3 bg-white/[0.03] border-l-2 border-red-600 rounded-lg">
                  <div className="flex justify-between text-[9px] font-bold">
                    <span className="text-red-500">From: {log.sender || log.number}</span>
                    <span className="text-white/30">{log.dateTime || 'SYNCED'}</span>
                  </div>
                  <p className="text-[11px] text-white/80">{log.message || log.body}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

// ... (Rest of the App component remains same, just ensure it uses selectedDevice and DeviceModal)
const App = () => {
  const [devices, setDevices] = useState<any[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const unsub = onValue(ref(db, 'clients'), (snap) => {
      const data = snap.val();
      if (data) {
        setDevices(Object.entries(data).map(([id, val]: [string, any]) => ({
          id,
          deviceName: id,
          battery: val.battery || 0,
          online: val.status === true || val.status === 'true',
          balance: val.balance || "0.00",
        })));
      }
    });
    return () => unsub();
  }, []);

  return (
    <div className="min-h-screen bg-black text-white p-4 font-mono">
      <h1 className="text-center text-4xl font-black text-red-600 mb-8 font-['Orbitron']">BLACK COBRA</h1>
      <div className="grid gap-4">
        {devices.map(dev => (
          <div key={dev.id} onClick={() => { setSelectedDevice(dev); setIsModalOpen(true); }} className="bg-zinc-900 p-6 rounded-3xl border border-red-900/30 flex justify-between cursor-pointer hover:border-red-600">
             <div>
               <h3 className="text-xl font-bold">{dev.deviceName}</h3>
               <span className={dev.online ? 'text-green-500' : 'text-red-900'}>{dev.online ? 'ONLINE' : 'OFFLINE'}</span>
             </div>
             <div className="text-right">
               <div className="text-xs">Battery: {dev.battery}%</div>
               <div className="text-xl font-black">₹{dev.balance}</div>
             </div>
          </div>
        ))}
      </div>
      {isModalOpen && selectedDevice && <DeviceModal device={selectedDevice} onClose={() => setIsModalOpen(false)} />}
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
