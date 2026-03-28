import { useState, useEffect } from 'react';
import { Play, Pause, Square, Settings, Plus, Terminal, Trash2, Power, PowerOff, Edit, Check, X, Trash } from 'lucide-react';

export default function App() {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [botState, setBotState] = useState<any>({ isRunning: false, isPaused: false, currentProfileId: null, currentAction: null });
  const [showLogs, setShowLogs] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState<any>({});
  const [funnelFiles, setFunnelFiles] = useState<any[]>([]);
  
  // New Profile Form
  const [newProfileId, setNewProfileId] = useState('');
  const [newProfileName, setNewProfileName] = useState('');

  // UI States
  const [profileToDelete, setProfileToDelete] = useState<string | null>(null);
  const [manualStatusChange, setManualStatusChange] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  useEffect(() => {
    fetchInitialData();
    const interval = setInterval(fetchDynamicData, 2000);
    return () => clearInterval(interval);
  }, []);

  const fetchInitialData = async () => {
    try {
      const [setRes, funRes] = await Promise.all([
        fetch('/api/settings'),
        fetch('/api/files/funnels')
      ]);
      if (!setRes.ok || !funRes.ok) throw new Error('API response not ok');
      setSettings(await setRes.json());
      setFunnelFiles(await funRes.json());
      fetchDynamicData();
    } catch (e) {
      console.error("Failed to fetch initial data", e);
    }
  };

  const fetchDynamicData = async () => {
    try {
      const [profRes, logRes, stateRes] = await Promise.all([
        fetch('/api/profiles'),
        fetch('/api/logs'),
        fetch('/api/bot/state')
      ]);
      if (!profRes.ok || !logRes.ok || !stateRes.ok) throw new Error('API response not ok');
      setProfiles(await profRes.json());
      setLogs(await logRes.json());
      setBotState(await stateRes.json());
    } catch (e) {
      console.error("Failed to fetch dynamic data", e);
    }
  };

  const addProfile = async (e: any) => {
    e.preventDefault();
    if (!newProfileId || !newProfileName) return;
    await fetch('/api/profiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: newProfileId, name: newProfileName })
    });
    setNewProfileId('');
    setNewProfileName('');
    fetchDynamicData();
  };

  const deleteProfile = async (id: string) => {
    await fetch(`/api/profiles/${id}`, { method: 'DELETE' });
    setProfileToDelete(null);
    fetchDynamicData();
  };

  const toggleProfileActive = async (id: string, currentIsActive: boolean, currentStatus: string) => {
    let newStatus = currentStatus;
    // If user turns ON a profile that was WARMUP - done, it transitions to DM - pending
    if (!currentIsActive && currentStatus === 'WARMUP - done') {
      newStatus = 'DM - pending';
    }
    await fetch(`/api/profiles/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !currentIsActive, status: newStatus })
    });
    fetchDynamicData();
  };

  const updateProfileStatus = async (id: string, newStatus: string) => {
    await fetch(`/api/profiles/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    fetchDynamicData();
  };

  const updateProfileFunnel = async (id: string, newFunnel: string) => {
    await fetch(`/api/profiles/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ funnelFile: newFunnel })
    });
    fetchDynamicData();
  };

  const saveProfileName = async (id: string) => {
    if (!editingName) return;
    await fetch(`/api/profiles/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editingName })
    });
    setEditingProfileId(null);
    fetchDynamicData();
  };

  const saveSettings = async (e: any) => {
    e.preventDefault();
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });
    setShowSettings(false);
  };

  const botAction = async (action: string) => {
    await fetch(`/api/bot/${action}`, { method: 'POST' });
    fetchDynamicData();
  };

  const clearLogs = async () => {
    await fetch('/api/logs', { method: 'DELETE' });
    fetchDynamicData();
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'NEW': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'WARMUP - pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'WARMUP - done': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'DM - pending': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'READY': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'FUNNEL': return 'bg-pink-500/20 text-pink-400 border-pink-500/30';
      case 'OFF': return 'bg-neutral-500/20 text-neutral-400 border-neutral-500/30';
      default: return 'bg-neutral-800 text-neutral-300 border-neutral-700';
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    const d = new Date(dateString);
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-neutral-100 font-sans flex flex-col">
      {/* HEADER */}
      <header className="bg-neutral-950 border-b border-neutral-800 p-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <span className="text-blue-500">Datezone</span> Bot Controller
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Status: {botState.isRunning ? (botState.isPaused ? <span className="text-yellow-500">Wstrzymany</span> : <span className="text-green-500">Działa ({botState.currentAction || 'Czeka'})</span>) : <span className="text-red-500">Zatrzymany</span>}
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => botAction('start')} disabled={botState.isRunning && !botState.isPaused} className="bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white px-4 py-2 rounded-md flex items-center gap-2 text-sm font-medium transition-colors">
            <Play size={16} /> Start
          </button>
          <button onClick={() => botAction('pause')} disabled={!botState.isRunning || botState.isPaused} className="bg-yellow-600 hover:bg-yellow-500 disabled:opacity-50 text-white px-4 py-2 rounded-md flex items-center gap-2 text-sm font-medium transition-colors">
            <Pause size={16} /> Pauza
          </button>
          <button onClick={() => botAction('stop')} disabled={!botState.isRunning} className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white px-4 py-2 rounded-md flex items-center gap-2 text-sm font-medium transition-colors">
            <Square size={16} /> Stop
          </button>
          <div className="w-px h-8 bg-neutral-700 mx-2"></div>
          <div className="flex flex-col gap-1 items-center justify-center mr-2">
            <span className="text-[10px] text-neutral-400 uppercase tracking-wider">Zmiana statusu</span>
            <button 
              onClick={() => setManualStatusChange(!manualStatusChange)} 
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${manualStatusChange ? 'bg-blue-500' : 'bg-neutral-700'}`}
            >
              <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${manualStatusChange ? 'translate-x-5' : 'translate-x-1'}`} />
            </button>
          </div>
          <button onClick={() => setShowSettings(true)} className="bg-neutral-800 hover:bg-neutral-700 text-white px-4 py-2 rounded-md flex items-center gap-2 text-sm font-medium transition-colors">
            <Settings size={16} /> Ustawienia
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6 overflow-auto">
        
        {/* ADD PROFILE FORM */}
        <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-4 mb-6">
          <h2 className="text-sm font-semibold text-neutral-300 mb-3 uppercase tracking-wider">Dodaj nowy profil</h2>
          <form onSubmit={addProfile} className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-xs text-neutral-500 mb-1">Nazwa konta (np. Kasia 22)</label>
              <input value={newProfileName} onChange={e => setNewProfileName(e.target.value)} type="text" className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-sm focus:border-blue-500 outline-none" placeholder="Nazwa profilu" />
            </div>
            <div className="flex-1">
              <label className="block text-xs text-neutral-500 mb-1">AdsPower ID (np. j8k2m1)</label>
              <input value={newProfileId} onChange={e => setNewProfileId(e.target.value)} type="text" className="w-full bg-neutral-900 border border-neutral-700 rounded p-2 text-sm focus:border-blue-500 outline-none" placeholder="ID z AdsPower" />
            </div>
            <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded text-sm font-medium flex items-center gap-2 h-[38px]">
              <Plus size={16} /> Dodaj
            </button>
          </form>
        </div>

        {/* PROFILES TABLE */}
        <div className="bg-neutral-950 border border-neutral-800 rounded-lg overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-900 border-b border-neutral-800 text-neutral-400">
              <tr>
                <th className="p-3 font-medium">ON/OFF</th>
                <th className="p-3 font-medium">Nazwa</th>
                <th className="p-3 font-medium">AdsPower ID</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Warmup</th>
                <th className="p-3 font-medium">Plik Funnel</th>
                <th className="p-3 font-medium">Data dodania</th>
                <th className="p-3 font-medium">Data koniec</th>
                <th className="p-3 font-medium text-right">Akcje</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {profiles.map((p: any) => (
                <tr key={p.id} className={`hover:bg-neutral-900/50 transition-colors ${botState.currentProfileId === p.id ? 'bg-blue-900/20' : ''}`}>
                  <td className="p-3">
                    <button onClick={() => toggleProfileActive(p.id, p.isActive, p.status)} className={`p-1.5 rounded-full ${p.isActive ? 'bg-green-500/20 text-green-500' : 'bg-neutral-700 text-neutral-400'}`}>
                      {p.isActive ? <Power size={16} /> : <PowerOff size={16} />}
                    </button>
                  </td>
                  <td className="p-3 font-medium text-white">
                    {editingProfileId === p.id ? (
                      <div className="flex items-center gap-2">
                        <input 
                          type="text" 
                          value={editingName} 
                          onChange={(e) => setEditingName(e.target.value)}
                          className="bg-neutral-800 border border-neutral-600 rounded px-2 py-1 text-sm w-32 outline-none"
                          autoFocus
                          onKeyDown={(e) => e.key === 'Enter' && saveProfileName(p.id)}
                        />
                        <button onClick={() => saveProfileName(p.id)} className="text-green-400 hover:text-green-300"><Check size={16} /></button>
                        <button onClick={() => setEditingProfileId(null)} className="text-red-400 hover:text-red-300"><X size={16} /></button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 group">
                        {p.name}
                        <button onClick={() => { setEditingProfileId(p.id); setEditingName(p.name); }} className="text-neutral-500 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Edit size={14} />
                        </button>
                      </div>
                    )}
                  </td>
                  <td className="p-3 text-neutral-400 font-mono text-xs">{p.id}</td>
                  <td className="p-3">
                    {manualStatusChange ? (
                      <select 
                        value={p.status} 
                        onChange={(e) => updateProfileStatus(p.id, e.target.value)}
                        className={`border rounded p-1 text-xs outline-none font-medium ${getStatusColor(p.status)}`}
                      >
                        <option value="NEW" className="text-blue-400 bg-neutral-900 font-semibold">NEW</option>
                        <option value="WARMUP - pending" className="text-yellow-400 bg-neutral-900 font-semibold">WARMUP - pending</option>
                        <option value="WARMUP - done" className="text-green-400 bg-neutral-900 font-semibold">WARMUP - done</option>
                        <option value="DM - pending" className="text-orange-400 bg-neutral-900 font-semibold">DM - pending</option>
                        <option value="READY" className="text-purple-400 bg-neutral-900 font-semibold">READY</option>
                        <option value="FUNNEL" className="text-pink-400 bg-neutral-900 font-semibold">FUNNEL</option>
                        <option value="OFF" className="text-neutral-400 bg-neutral-900 font-semibold">OFF</option>
                      </select>
                    ) : (
                      <span className={`px-2 py-1 rounded text-xs font-medium border ${getStatusColor(p.status)}`}>
                        {p.status}
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 bg-neutral-800 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500" style={{ width: `${(p.warmupSessions / 4) * 100}%` }}></div>
                      </div>
                      <span className="text-xs text-neutral-400">{p.warmupSessions}/4</span>
                    </div>
                  </td>
                  <td className="p-3">
                    <select 
                      value={p.funnelFile} 
                      onChange={(e) => updateProfileFunnel(p.id, e.target.value)}
                      className="bg-neutral-900 border border-neutral-700 rounded p-1 text-xs outline-none"
                    >
                      {funnelFiles.map(f => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </td>
                  <td className="p-3 text-xs text-neutral-400">
                    {formatDate(p.createdAt)}
                  </td>
                  <td className="p-3 text-xs text-neutral-400">
                    {formatDate(p.warmupDoneAt)}
                  </td>
                  <td className="p-3 text-right">
                    <button onClick={() => setProfileToDelete(p.id)} className="text-red-400 hover:text-red-300 p-1">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {profiles.length === 0 && (
                <tr><td colSpan="9" className="p-6 text-center text-neutral-500">Brak dodanych profili.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* LOG CONSOLE */}
      <div className={`bg-black border-t border-neutral-800 transition-all duration-300 ${showLogs ? 'h-64' : 'h-10'}`}>
        <div className="flex justify-between items-center p-2 bg-neutral-900 border-b border-neutral-800">
          <div className="flex items-center gap-2 text-sm font-medium text-neutral-300 cursor-pointer flex-1" onClick={() => setShowLogs(!showLogs)}>
            <Terminal size={16} /> Konsola Logów
            <span className="text-xs text-neutral-500 ml-2">{showLogs ? '(Zwiń)' : '(Rozwiń)'}</span>
          </div>
          {showLogs && (
            <button onClick={clearLogs} className="flex items-center gap-1 text-xs text-neutral-400 hover:text-white bg-neutral-800 hover:bg-neutral-700 px-2 py-1 rounded transition-colors">
              <Trash size={12} /> Czyść
            </button>
          )}
        </div>
        {showLogs && (
          <div className="p-3 h-[calc(100%-40px)] overflow-y-auto font-mono text-xs text-neutral-400 space-y-1">
            {logs.map((log: any, index: number) => (
              <div key={`${log.id}-${index}`}>
                <span className="text-neutral-600">[{new Date(log.timestamp).toLocaleTimeString()}]</span> {log.message}
              </div>
            ))}
            {logs.length === 0 && <div>Brak logów...</div>}
          </div>
        )}
      </div>

      {/* SETTINGS MODAL */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-neutral-900 border border-neutral-800 rounded-lg w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-white mb-4">Ustawienia ogólne</h2>
            <form onSubmit={saveSettings} className="space-y-4">
              <div>
                <label className="block text-xs text-neutral-400 mb-1">AdsPower API URL</label>
                <input type="text" value={settings.apiBaseUrl || ''} onChange={e => setSettings({...settings, apiBaseUrl: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded p-2 text-sm text-white outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Min Follows</label>
                  <input type="number" value={settings.minFollows || ''} onChange={e => setSettings({...settings, minFollows: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded p-2 text-sm text-white outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Max Follows</label>
                  <input type="number" value={settings.maxFollows || ''} onChange={e => setSettings({...settings, maxFollows: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded p-2 text-sm text-white outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Min Przerwa (minuty)</label>
                  <input type="number" value={settings.minWaitMinutes || ''} onChange={e => setSettings({...settings, minWaitMinutes: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded p-2 text-sm text-white outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 mb-1">Max Przerwa (minuty)</label>
                  <input type="number" value={settings.maxWaitMinutes || ''} onChange={e => setSettings({...settings, maxWaitMinutes: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded p-2 text-sm text-white outline-none" />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setShowSettings(false)} className="px-4 py-2 text-sm text-neutral-400 hover:text-white">Anuluj</button>
                <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded text-sm font-medium">Zapisz</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {profileToDelete && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-neutral-900 border border-neutral-800 rounded-lg w-full max-w-sm p-6 text-center">
            <Trash2 size={48} className="mx-auto text-red-500 mb-4 opacity-80" />
            <h2 className="text-lg font-bold text-white mb-2">Usuń profil</h2>
            <p className="text-sm text-neutral-400 mb-6">Czy na pewno chcesz usunąć ten profil? Tej operacji nie można cofnąć.</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setProfileToDelete(null)} className="px-4 py-2 text-sm text-neutral-400 hover:text-white bg-neutral-800 hover:bg-neutral-700 rounded transition-colors">Anuluj</button>
              <button onClick={() => deleteProfile(profileToDelete)} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded text-sm font-medium transition-colors">Usuń profil</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
