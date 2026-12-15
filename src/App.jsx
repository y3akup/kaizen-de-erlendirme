import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';
import {
  Award, CheckCircle2, ClipboardCheck, Download, Edit3, FileSpreadsheet,
  LogOut, Plus, Printer, Search, ShieldCheck, Trash2, UserPlus, Users, X
} from 'lucide-react';

const CRITERIA = [
  { id: 1, step: 'PLANLA', text: 'Problemin tanımında kullanılan 5N1K aracındaki soruların cevabı uygun mu?', max: 10 },
  { id: 2, step: 'PLANLA', text: 'Problem tanımı skeç ve görsellerle desteklenmiş mi?', max: 4 },
  { id: 3, step: 'PLANLA', text: 'Oluşan israf / kayıba yönelik güvenlik/maliyet/kalite hesaplamaları, tanımlarıyla birlikte doğru yazılmış mı?', max: 3 },
  { id: 4, step: 'PLANLA', text: 'Problemin tüm olası alt problemleri belirlenip probleme etkilerinin olup olmadığı sorulmuş mu?', max: 3 },
  { id: 5, step: 'PLANLA', text: 'Kök neden analizinde belirlenen nedenler neden analizi/balık kılçığı metotu ile doğrulanarak, nihai kök neden/nedenlere ulaşılmış mı?', max: 10 },
  { id: 6, step: 'PLANLA', text: 'Problemin çözümüne yönelik ölçülebilir, açıklanabilir, ulaşılabilir net bir hedef verilmiş mi?', max: 5 },
  { id: 7, step: 'PLANLA', text: 'Genel anlamda Planlama Adımı görsel takip edilebilirlik açısından uygun mu?', max: 5 },
  { id: 8, step: 'UYGULA', text: 'Kök neden/nedenler için belirlenen karşı önlemlerin nasıl uygulandığı açıklanmış mı?', max: 10 },
  { id: 9, step: 'UYGULA', text: 'Alınan karşı önlem/önlemler skeç ve görseller ile desteklenmiş mi?', max: 10 },
  { id: 10, step: 'UYGULA', text: 'Uygulama maliyeti hesaplanmış mı?', max: 5 },
  { id: 11, step: 'UYGULA', text: 'Uygulama Adımı görsel takip edilebilirlik açısından uygun mu?', max: 5 },
  { id: 12, step: 'KONTROL ET', text: 'Faaliyetlerin sonucu problemin gidişat grafik ile gösterilmiş mi?', max: 5 },
  { id: 13, step: 'KONTROL ET', text: 'Maliyet-Kazanım hesabı doğru bir şekilde yapılmış mı?', max: 5 },
  { id: 14, step: 'KONTROL ET', text: 'Genel anlamda kontrol adımı görsel takip edilebilirlik açısından uygun mu?', max: 5 },
  { id: 15, step: 'ÖNLEM AL', text: 'Problemin gelecek projelerde/ürünlerde çıkmamasını garanti edecek önlemler alınmış mı?', max: 5 },
  { id: 16, step: 'ÖNLEM AL', text: 'Uygulanan çözümler ve sürdürebilirlik faaliyetleri birlikte değerlendirildiğinde etkin mi?', max: 5 },
  { id: 17, step: 'ÖNLEM AL', text: 'Genel anlamda Önlem adımı görsel takip edilebilirlik açısından uygun mu?', max: 5 },
];

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('kaizen_session');
    return saved ? JSON.parse(saved) : null;
  });
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('form'); // form | report | users
  const [users, setUsers] = useState([]);
  const [evaluations, setEvaluations] = useState([]);

  // Değerlendirme Formu State
  const [kaizenNo, setKaizenNo] = useState('');
  const [kaizenLeader, setKaizenLeader] = useState('');
  const [department, setDepartment] = useState('');
  const [notes, setNotes] = useState('');
  const [scores, setScores] = useState(() => Object.fromEntries(CRITERIA.map(c => [c.id, 0])));
  const [savingForm, setSavingForm] = useState(false);
  const [formMsg, setFormMsg] = useState('');

  // Rapor & Sertifika State
  const [searchTerm, setSearchTerm] = useState('');
  const [certificateData, setCertificateData] = useState(null);

  // Admin Kullanıcı Yönetimi State
  const [newUser, setNewUser] = useState({ username: '', password: '', full_name: '', department: '', role: 'juri' });
  const [bulkText, setBulkText] = useState('');
  const [editingUser, setEditingUser] = useState(null);

  useEffect(() => {
    if (currentUser) {
      fetchAllData();
    }
  }, [currentUser]);

  const fetchAllData = async () => {
    setLoading(true);
    const [uRes, eRes] = await Promise.all([
      supabase.from('kaizen_users').select('*').order('created_at', { ascending: true }),
      supabase.from('kaizen_evaluations').select('*').order('created_at', { ascending: false })
    ]);
    if (uRes.data) setUsers(uRes.data);
    if (eRes.data) setEvaluations(eRes.data);
    setLoading(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoading(true);
    const { data, error } = await supabase
      .from('kaizen_users')
      .select('*')
      .eq('username', loginUser.trim())
      .eq('password', loginPass.trim())
      .single();

    setLoading(false);
    if (error || !data) {
      setLoginError('Kullanıcı adı veya şifre hatalı!');
      return;
    }
    setCurrentUser(data);
    localStorage.setItem('kaizen_session', JSON.stringify(data));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('kaizen_session');
    setLoginUser('');
    setLoginPass('');
  };

  // Kaizen No yazıldığında mevcut kaydı veya kullanıcının önceki puanını getir
  const handleKaizenNoBlur = () => {
    const cleanNo = kaizenNo.trim().toUpperCase();
    if (!cleanNo) return;
    setKaizenNo(cleanNo);

    const existingAny = evaluations.find(e => e.kaizen_no === cleanNo);
    if (existingAny) {
      if (!kaizenLeader) setKaizenLeader(existingAny.kaizen_leader);
      if (!department) setDepartment(existingAny.department || '');
    }

    const myExisting = evaluations.find(
      e => e.kaizen_no === cleanNo && e.evaluator_username === currentUser.username
    );
    if (myExisting) {
      setScores(myExisting.scores);
      setNotes(myExisting.notes || '');
      setFormMsg('Bu Kaizen için önceki değerlendirmeniz yüklendi. Güncelleyebilirsiniz.');
    }
  };

  const totalScore = useMemo(
    () => Object.values(scores).reduce((acc, val) => acc + (Number(val) || 0), 0),
    [scores]
  );

  const handleSaveEvaluation = async (e) => {
    e.preventDefault();
    if (!kaizenNo.trim() || !kaizenLeader.trim()) {
      alert('Lütfen Kaizen No ve Kaizen Lideri alanlarını doldurun.');
      return;
    }

    setSavingForm(true);
    setFormMsg('');

    const payload = {
      kaizen_no: kaizenNo.trim().toUpperCase(),
      kaizen_leader: kaizenLeader.trim(),
      department: department.trim(),
      evaluator_username: currentUser.username,
      evaluator_name: currentUser.full_name,
      scores,
      total_score: totalScore,
      notes: notes.trim(),
      evaluated_at: new Date().toISOString().slice(0, 10)
    };

    const { error } = await supabase
      .from('kaizen_evaluations')
      .upsert(payload, { onConflict: 'kaizen_no,evaluator_username' });

    setSavingForm(false);
    if (error) {
      alert('Kayıt sırasında hata oluştu: ' + error.message);
      return;
    }

    setFormMsg(`✅ ${payload.kaizen_no} numaralı Kaizen değerlendirmeniz (${totalScore} puan) kaydedildi!`);
    setKaizenNo('');
    setKaizenLeader('');
    setDepartment('');
    setNotes('');
    setScores(Object.fromEntries(CRITERIA.map(c => [c.id, 0])));
    fetchAllData();
  };

  // Kaizen Bazlı Ortalama Hesaplama
  const aggregatedKaizens = useMemo(() => {
    const map = {};
    evaluations.forEach(ev => {
      if (!map[ev.kaizen_no]) {
        map[ev.kaizen_no] = {
          kaizen_no: ev.kaizen_no,
          kaizen_leader: ev.kaizen_leader,
          department: ev.department || '-',
          records: []
        };
      }
      map[ev.kaizen_no].records.push(ev);
    });

    return Object.values(map)
      .map(item => {
        const sum = item.records.reduce((s, r) => s + Number(r.total_score), 0);
        const avg = +(sum / item.records.length).toFixed(2);
        return {
          ...item,
          count: item.records.length,
          sum,
          average: avg,
          passed: avg >= 75
        };
      })
      .filter(
        item =>
          item.kaizen_no.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.kaizen_leader.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.department.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => b.average - a.average);
  }, [evaluations, searchTerm]);

  // CSV İndirme
  const exportCSV = () => {
    const headers = ['Kaizen No', 'Kaizen Lideri', 'Bölüm', 'Jüri Sayısı', 'Toplam Puan', 'Ortalama Puan', 'Sertifika Durumu', 'Jüri Detayları'];
    const rows = aggregatedKaizens.map(k => [
      k.kaizen_no,
      k.kaizen_leader,
      k.department,
      k.count,
      k.sum,
      k.average.toString().replace('.', ','),
      k.passed ? 'SERTİFİKA KAZANDI' : 'BARAJ ALTI (<75)',
      k.records.map(r => `${r.evaluator_name}: ${r.total_score}`).join(' | ')
    ]);

    const csvContent = '\uFEFF' + [headers, ...rows].map(e => e.map(v => `"${v}"`).join(';')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Kaizen_Ortalama_Raporu_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  // Admin Kullanıcı İşlemleri
  const handleAddUser = async (e) => {
    e.preventDefault();
    if (!newUser.username.trim() || !newUser.password.trim() || !newUser.full_name.trim()) return;
    const { error } = await supabase.from('kaizen_users').insert([{
      username: newUser.username.trim(),
      password: newUser.password.trim(),
      full_name: newUser.full_name.trim(),
      department: newUser.department.trim(),
      role: newUser.role
    }]);
    if (error) {
      alert('Kullanıcı eklenemedi (kullanıcı adı zaten kayıtlı olabilir): ' + error.message);
      return;
    }
    setNewUser({ username: '', password: '', full_name: '', department: '', role: 'juri' });
    fetchAllData();
  };

  const handleBulkImport = async () => {
    const lines = bulkText.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return;

    const rows = lines.map(line => {
      const parts = line.split(/[;,\t]+/).map(p => p.trim());
      return {
        username: parts[0],
        password: parts[1] || '1234',
        full_name: parts[2] || parts[0],
        department: parts[3] || '',
        role: parts[4] === 'admin' ? 'admin' : 'juri'
      };
    }).filter(r => r.username);

    const { error } = await supabase.from('kaizen_users').upsert(rows, { onConflict: 'username' });
    if (error) {
      alert('Toplu yükleme hatası: ' + error.message);
      return;
    }
    setBulkText('');
    alert(`${rows.length} kullanıcı başarıyla eklendi/güncellendi.`);
    fetchAllData();
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    const { error } = await supabase
      .from('kaizen_users')
      .update({
        username: editingUser.username.trim(),
        password: editingUser.password.trim(),
        full_name: editingUser.full_name.trim(),
        department: editingUser.department.trim(),
        role: editingUser.role
      })
      .eq('id', editingUser.id);

    if (error) {
      alert('Güncelleme hatası: ' + error.message);
      return;
    }
    setEditingUser(null);
    fetchAllData();
  };

  const handleDeleteUser = async (id, username) => {
    if (username === currentUser.username) {
      alert('Kendi aktif admin hesabınızı silemezsiniz.');
      return;
    }
    if (!confirm(`${username} kullanıcısını silmek istediğinize emin misiniz?`)) return;
    await supabase.from('kaizen_users').delete().eq('id', id);
    fetchAllData();
  };

  const handleDeleteEvaluation = async (id) => {
    if (!confirm('Bu değerlendirme kaydını silmek istediğinize emin misiniz?')) return;
    await supabase.from('kaizen_evaluations').delete().eq('id', id);
    fetchAllData();
  };

  // GİRİŞ EKRANI
  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: '#002B45', fontFamily: 'Tahoma, sans-serif' }}>
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-8 border-t-8" style={{ borderColor: '#45B4AA' }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 rounded-lg" style={{ backgroundColor: '#002B45' }}>
              <Award className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold" style={{ color: '#002B45' }}>KAİZEN DEĞERLENDİRME</h1>
              <p className="text-xs text-gray-500">Jüri Puanlama & Sertifika Yönetim Sistemi</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-bold mb-1" style={{ color: '#002B45' }}>Kullanıcı Adı</label>
              <input
                type="text"
                required
                value={loginUser}
                onChange={e => setLoginUser(e.target.value)}
                placeholder="Kullanıcı adınızı girin"
                className="w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
                style={{ borderColor: '#C4C7C8' }}
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-1" style={{ color: '#002B45' }}>Şifre</label>
              <input
                type="password"
                required
                value={loginPass}
                onChange={e => setLoginPass(e.target.value)}
                placeholder="••••••"
                className="w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
                style={{ borderColor: '#C4C7C8' }}
              />
            </div>
            {loginError && <p className="text-red-600 text-xs font-bold">{loginError}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg text-white font-bold text-sm transition hover:opacity-90"
              style={{ backgroundColor: '#45B4AA' }}
            >
              {loading ? 'Giriş Yapılıyor...' : 'Sisteme Giriş Yap'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ fontFamily: 'Tahoma, sans-serif', backgroundColor: '#F3F5F7' }}>
      {/* ÜST BAŞLIK */}
      <header className="text-white shadow-md print:hidden" style={{ backgroundColor: '#002B45' }}>
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Award className="w-7 h-7" style={{ color: '#45B4AA' }} />
            <div>
              <h1 className="font-bold text-base md:text-lg tracking-wide">KAİZEN DEĞERLENDİRME SİSTEMİ</h1>
              <p className="text-xs text-gray-300">75 Puan Sertifika Barajı • Çoklu Jüri Ortalama Raporu</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right text-xs">
              <div className="font-bold text-white">{currentUser.full_name}</div>
              <div style={{ color: '#45B4AA' }}>
                {currentUser.role === 'admin' ? 'Yönetici (Admin)' : 'Değerlendirme Jürisi'}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold bg-white/10 hover:bg-white/20 transition"
            >
              <LogOut className="w-4 h-4" /> Çıkış
            </button>
          </div>
        </div>

        {/* NAVİGASYON SEKMELERİ */}
        <div className="max-w-7xl mx-auto px-4 flex gap-2 border-t border-white/10 pt-2">
          <button
            onClick={() => setActiveTab('form')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-t-lg transition ${
              activeTab === 'form' ? 'bg-white text-[#002B45]' : 'text-gray-200 hover:bg-white/10'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" /> Kaizen Değerlendir
          </button>
          <button
            onClick={() => setActiveTab('report')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-t-lg transition ${
              activeTab === 'report' ? 'bg-white text-[#002B45]' : 'text-gray-200 hover:bg-white/10'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" /> Ortalama & Sertifika Raporu ({aggregatedKaizens.length})
          </button>
          {currentUser.role === 'admin' && (
            <button
              onClick={() => setActiveTab('users')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-t-lg transition ${
                activeTab === 'users' ? 'bg-white text-[#002B45]' : 'text-gray-200 hover:bg-white/10'
              }`}
            >
              <Users className="w-4 h-4" /> Kullanıcı & Şifre Yönetimi ({users.length})
            </button>
          )}
        </div>
      </header>

      {/* ANA İÇERİK */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 print:p-0">
        {/* 1. SEKME: KAİZEN DEĞERLENDİRME FORMU */}
        {activeTab === 'form' && (
          <form onSubmit={handleSaveEvaluation} className="space-y-4">
            <div className="bg-white rounded-xl shadow p-5 border-l-4" style={{ borderColor: '#45B4AA' }}>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <h2 className="font-bold text-base" style={{ color: '#002B45' }}>KAİZEN BİLGİLERİ</h2>
                <div className="flex items-center gap-3 px-4 py-2 rounded-lg" style={{ backgroundColor: totalScore >= 75 ? '#E6F7F5' : '#F3F5F7' }}>
                  <span className="text-xs font-bold text-gray-600">ANLIK PUAN:</span>
                  <span className="text-2xl font-bold" style={{ color: totalScore >= 75 ? '#45B4AA' : '#002B45' }}>
                    {totalScore} / 100
                  </span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${totalScore >= 75 ? 'bg-[#45B4AA] text-white' : 'bg-gray-300 text-gray-700'}`}>
                    {totalScore >= 75 ? 'SERTİFİKA BARAJI GEÇİLDİ' : '75 BARAJ ALTI'}
                  </span>
                </div>
              </div>

              {formMsg && (
                <div className="mb-4 p-3 rounded-lg text-xs font-bold bg-teal-50 text-teal-900 border border-teal-200">
                  {formMsg}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1" style={{ color: '#002B45' }}>Kaizen No *</label>
                  <input
                    type="text"
                    required
                    value={kaizenNo}
                    onChange={e => setKaizenNo(e.target.value)}
                    onBlur={handleKaizenNoBlur}
                    placeholder="Örn: KZN-2026-01"
                    className="w-full border rounded-lg px-3 py-2 text-sm uppercase font-bold"
                    style={{ borderColor: '#C4C7C8' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1" style={{ color: '#002B45' }}>Kaizen Lideri *</label>
                  <input
                    type="text"
                    required
                    value={kaizenLeader}
                    onChange={e => setKaizenLeader(e.target.value)}
                    placeholder="Ad Soyad"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    style={{ borderColor: '#C4C7C8' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1" style={{ color: '#002B45' }}>Bölüm / Hat</label>
                  <input
                    type="text"
                    value={department}
                    onChange={e => setDepartment(e.target.value)}
                    placeholder="Örn: Montaj Hattı"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                    style={{ borderColor: '#C4C7C8' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1" style={{ color: '#002B45' }}>Değerlendiren Jüri</label>
                  <input
                    type="text"
                    disabled
                    value={currentUser.full_name}
                    className="w-full border rounded-lg px-3 py-2 text-sm bg-gray-100 text-gray-600 font-bold"
                    style={{ borderColor: '#C4C7C8' }}
                  />
                </div>
              </div>
            </div>

            {/* 17 KRİTER TABLOSU */}
            <div className="bg-white rounded-xl shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-white text-xs" style={{ backgroundColor: '#002B45' }}>
                      <th className="p-3 w-12 text-center">No</th>
                      <th className="p-3 w-28">PUKÖ Adımı</th>
                      <th className="p-3">Denetim ve Rehberlik Maddeleri</th>
                      <th className="p-3 w-20 text-center">Max Puan</th>
                      <th className="p-3 w-48 text-center">Verilen Puan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-sm" style={{ borderColor: '#C4C7C8' }}>
                    {CRITERIA.map(c => (
                      <tr key={c.id} className="hover:bg-gray-50">
                        <td className="p-3 text-center font-bold" style={{ color: '#002B45' }}>{c.id}</td>
                        <td className="p-3">
                          <span className="text-[11px] font-bold px-2 py-1 rounded text-white" style={{ backgroundColor: '#45B4AA' }}>
                            {c.step}
                          </span>
                        </td>
                        <td className="p-3 text-gray-800 text-xs md:text-sm">{c.text}</td>
                        <td className="p-3 text-center font-bold text-gray-600">{c.max}p</td>
                        <td className="p-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setScores(prev => ({ ...prev, [c.id]: 0 }))}
                              className={`px-2 py-1 text-xs rounded font-bold border ${scores[c.id] === 0 ? 'bg-gray-700 text-white' : 'bg-white text-gray-600'}`}
                            >
                              0
                            </button>
                            <button
                              type="button"
                              onClick={() => setScores(prev => ({ ...prev, [c.id]: c.max / 2 }))}
                              className={`px-2 py-1 text-xs rounded font-bold border ${scores[c.id] === c.max / 2 ? 'bg-[#002B45] text-white' : 'bg-white text-gray-600'}`}
                            >
                              {c.max / 2}
                            </button>
                            <button
                              type="button"
                              onClick={() => setScores(prev => ({ ...prev, [c.id]: c.max }))}
                              className={`px-2 py-1 text-xs rounded font-bold border ${scores[c.id] === c.max ? 'bg-[#45B4AA] text-white' : 'bg-white text-gray-600'}`}
                            >
                              {c.max}
                            </button>
                            <input
                              type="number"
                              min="0"
                              max={c.max}
                              step="0.5"
                              value={scores[c.id]}
                              onChange={e => {
                                const val = Math.min(c.max, Math.max(0, Number(e.target.value)));
                                setScores(prev => ({ ...prev, [c.id]: val }));
                              }}
                              className="w-16 border rounded px-2 py-1 text-center font-bold text-sm"
                              style={{ borderColor: '#C4C7C8' }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-4 bg-gray-50 border-t flex flex-wrap items-center justify-between gap-4">
                <input
                  type="text"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Jüri değerlendirme notu / geri bildirimi (isteğe bağlı)..."
                  className="flex-1 min-w-[250px] border rounded-lg px-3 py-2 text-xs"
                  style={{ borderColor: '#C4C7C8' }}
                />
                <button
                  type="submit"
                  disabled={savingForm}
                  className="px-6 py-2.5 rounded-lg text-white font-bold text-sm shadow hover:opacity-90 transition"
                  style={{ backgroundColor: '#002B45' }}
                >
                  {savingForm ? 'Kaydediliyor...' : `Değerlendirmeyi Kaydet (${totalScore} Puan)`}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* 2. SEKME: ORTALAMA & SERTİFİKA RAPORU */}
        {activeTab === 'report' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Kaizen No, Lider veya Bölüm ara..."
                  className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm"
                  style={{ borderColor: '#C4C7C8' }}
                />
              </div>
              <button
                onClick={exportCSV}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-white text-xs font-bold"
                style={{ backgroundColor: '#45B4AA' }}
              >
                <Download className="w-4 h-4" /> Excel (CSV) Rapor İndir
              </button>
            </div>

            {/* SERTİFİKA ÖNİZLEME MODALI */}
            {certificateData && (
              <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 print:static print:bg-white print:p-0">
                <div className="bg-white rounded-xl max-w-3xl w-full p-8 border-8 relative shadow-2xl print:shadow-none print:w-full" style={{ borderColor: '#002B45' }}>
                  <div className="flex justify-end gap-2 mb-4 print:hidden">
                    <button
                      onClick={() => window.print()}
                      className="flex items-center gap-1.5 px-4 py-2 rounded text-white text-xs font-bold"
                      style={{ backgroundColor: '#45B4AA' }}
                    >
                      <Printer className="w-4 h-4" /> Yazdır / PDF Kaydet
                    </button>
                    <button
                      onClick={() => setCertificateData(null)}
                      className="p-2 rounded bg-gray-200 hover:bg-gray-300"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="border-4 p-8 text-center space-y-5" style={{ borderColor: '#45B4AA' }}>
                    <Award className="w-16 h-16 mx-auto" style={{ color: '#002B45' }} />
                    <h2 className="text-3xl font-bold tracking-widest" style={{ color: '#002B45' }}>
                      KAİZEN BAŞARI SERTİFİKASI
                    </h2>
                    <p className="text-sm text-gray-600">
                      Sürekli iyileştirme faaliyetleri kapsamında gerçekleştirilen aşağıdaki Kaizen çalışması,
                      Değerlendirme Kurulu tarafından yapılan puanlama sonucunda <strong>75 puan</strong> barajını aşarak bu sertifikayı almaya hak kazanmıştır.
                    </p>
                    <div className="py-4 px-6 rounded-lg inline-block" style={{ backgroundColor: '#F3F5F7' }}>
                      <div className="text-xs text-gray-500">KAİZEN LİDERİ</div>
                      <div className="text-2xl font-bold mt-1" style={{ color: '#002B45' }}>{certificateData.kaizen_leader}</div>
                      <div className="text-sm font-bold mt-2" style={{ color: '#45B4AA' }}>
                        Kaizen No: {certificateData.kaizen_no} • Bölüm: {certificateData.department}
                      </div>
                    </div>
                    <div className="text-lg font-bold" style={{ color: '#002B45' }}>
                      Kurul Ortalama Puanı: {certificateData.average} / 100 ({certificateData.count} Jüri Değerlendirmesi)
                    </div>
                    <div className="pt-6 flex justify-around text-xs text-gray-600">
                      <div>
                        <div className="border-t border-gray-400 w-40 pt-1">Yalın Üretim Yöneticisi</div>
                      </div>
                      <div>
                        <div className="border-t border-gray-400 w-40 pt-1">Değerlendirme Kurulu</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* KAİZEN ORTALAMA LİSTESİ */}
            <div className="space-y-3 print:hidden">
              {aggregatedKaizens.map(item => (
                <div key={item.kaizen_no} className="bg-white rounded-xl shadow p-4 border-l-4" style={{ borderColor: item.passed ? '#45B4AA' : '#C4C7C8' }}>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold" style={{ color: '#002B45' }}>{item.kaizen_no}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-gray-100 font-bold text-gray-700">{item.department}</span>
                        {item.passed ? (
                          <span className="flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded text-white" style={{ backgroundColor: '#45B4AA' }}>
                            <CheckCircle2 className="w-3.5 h-3.5" /> SERTİFİKA KAZANDI
                          </span>
                        ) : (
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-gray-200 text-gray-700">
                            BARAJ ALTI (&lt;75)
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-gray-700 mt-1">
                        Kaizen Lideri: <strong>{item.kaizen_leader}</strong> • Değerlendiren Jüri: <strong>{item.count} Kişi</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-[11px] text-gray-500">Toplam: {item.sum}p / {item.count}</div>
                        <div className="text-xl font-bold" style={{ color: item.passed ? '#45B4AA' : '#002B45' }}>
                          Ort: {item.average}
                        </div>
                      </div>

                      {item.passed && (
                        <button
                          onClick={() => setCertificateData(item)}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-white text-xs font-bold hover:opacity-90"
                          style={{ backgroundColor: '#002B45' }}
                        >
                          <Award className="w-4 h-4" /> Sertifika
                        </button>
                      )}
                    </div>
                  </div>

                  {/* JÜRİ DETAYLARI */}
                  <div className="mt-3 pt-3 border-t flex flex-wrap gap-2">
                    {item.records.map(rec => (
                      <div key={rec.id} className="flex items-center gap-2 text-xs bg-gray-50 border rounded px-2.5 py-1">
                        <span className="font-bold text-gray-700">{rec.evaluator_name}:</span>
                        <span className="font-bold" style={{ color: '#002B45' }}>{rec.total_score}p</span>
                        {rec.notes && <span className="text-gray-500 italic">({rec.notes})</span>}
                        {currentUser.role === 'admin' && (
                          <button onClick={() => handleDeleteEvaluation(rec.id)} className="text-red-500 hover:text-red-700 ml-1" title="Kaydı Sil">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {aggregatedKaizens.length === 0 && (
                <div className="bg-white rounded-xl p-8 text-center text-sm text-gray-500">
                  Henüz değerlendirme kaydı bulunmuyor.
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. SEKME: KULLANICI & ŞİFRE YÖNETİMİ (SADECE ADMIN) */}
        {activeTab === 'users' && currentUser.role === 'admin' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* SOL: TEKLİ & TOPLU EKLEME */}
            <div className="space-y-4">
              <form onSubmit={handleAddUser} className="bg-white rounded-xl shadow p-4 space-y-3">
                <h3 className="font-bold text-sm flex items-center gap-2" style={{ color: '#002B45' }}>
                  <UserPlus className="w-4 h-4" style={{ color: '#45B4AA' }} /> Yeni Jüri / Kullanıcı Ekle
                </h3>
                <input
                  type="text"
                  required
                  placeholder="Kullanıcı Adı (Örn: ahmet.yilmaz)"
                  value={newUser.username}
                  onChange={e => setNewUser({ ...newUser, username: e.target.value })}
                  className="w-full border rounded px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Şifre"
                  value={newUser.password}
                  onChange={e => setNewUser({ ...newUser, password: e.target.value })}
                  className="w-full border rounded px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Ad Soyad"
                  value={newUser.full_name}
                  onChange={e => setNewUser({ ...newUser, full_name: e.target.value })}
                  className="w-full border rounded px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Bölüm / Birim"
                  value={newUser.department}
                  onChange={e => setNewUser({ ...newUser, department: e.target.value })}
                  className="w-full border rounded px-3 py-2 text-xs"
                />
                <select
                  value={newUser.role}
                  onChange={e => setNewUser({ ...newUser, role: e.target.value })}
                  className="w-full border rounded px-3 py-2 text-xs font-bold"
                >
                  <option value="juri">Değerlendirme Jürisi</option>
                  <option value="admin">Yönetici (Admin)</option>
                </select>
                <button type="submit" className="w-full py-2 rounded text-white text-xs font-bold" style={{ backgroundColor: '#002B45' }}>
                  Kullanıcıyı Kaydet
                </button>
              </form>

              <div className="bg-white rounded-xl shadow p-4 space-y-2">
                <h3 className="font-bold text-sm flex items-center gap-2" style={{ color: '#002B45' }}>
                  <Plus className="w-4 h-4" style={{ color: '#45B4AA' }} /> Toplu Liste Yapıştır
                </h3>
                <p className="text-[11px] text-gray-500">
                  Her satıra: <strong>kullanici_adi, sifre, Ad Soyad, Bölüm</strong> yazın (Excel'den kopyalayıp yapıştırabilirsiniz).
                </p>
                <textarea
                  rows="5"
                  value={bulkText}
                  onChange={e => setBulkText(e.target.value)}
                  placeholder={"ali.kaya, 1234, Ali Kaya, Kalite\nayse.demir, 5678, Ayşe Demir, Üretim"}
                  className="w-full border rounded p-2 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={handleBulkImport}
                  className="w-full py-2 rounded text-white text-xs font-bold"
                  style={{ backgroundColor: '#45B4AA' }}
                >
                  Listeyi Toplu Yükle / Güncelle
                </button>
              </div>
            </div>

            {/* SAĞ: KAYITLI KULLANICILAR LİSTESİ & DÜZENLEME */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow overflow-hidden">
              <div className="p-4 border-b flex items-center justify-between" style={{ backgroundColor: '#002B45' }}>
                <h3 className="font-bold text-sm text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" style={{ color: '#45B4AA' }} /> Kayıtlı Kullanıcılar ve Şifreler
                </h3>
              </div>

              {editingUser && (
                <form onSubmit={handleUpdateUser} className="p-4 bg-teal-50 border-b grid grid-cols-1 md:grid-cols-5 gap-2 items-center">
                  <input
                    type="text"
                    required
                    value={editingUser.username}
                    onChange={e => setEditingUser({ ...editingUser, username: e.target.value })}
                    className="border rounded px-2 py-1.5 text-xs bg-white"
                    placeholder="Kullanıcı Adı"
                  />
                  <input
                    type="text"
                    required
                    value={editingUser.password}
                    onChange={e => setEditingUser({ ...editingUser, password: e.target.value })}
                    className="border rounded px-2 py-1.5 text-xs bg-white font-bold"
                    placeholder="Yeni Şifre"
                  />
                  <input
                    type="text"
                    required
                    value={editingUser.full_name}
                    onChange={e => setEditingUser({ ...editingUser, full_name: e.target.value })}
                    className="border rounded px-2 py-1.5 text-xs bg-white"
                    placeholder="Ad Soyad"
                  />
                  <select
                    value={editingUser.role}
                    onChange={e => setEditingUser({ ...editingUser, role: e.target.value })}
                    className="border rounded px-2 py-1.5 text-xs bg-white"
                  >
                    <option value="juri">Jüri</option>
                    <option value="admin">Admin</option>
                  </select>
                  <div className="flex gap-1">
                    <button type="submit" className="flex-1 py-1.5 rounded text-white text-xs font-bold bg-[#002B45]">Kaydet</button>
                    <button type="button" onClick={() => setEditingUser(null)} className="px-2 py-1.5 rounded bg-gray-300 text-xs font-bold">İptal</button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-100 text-gray-700 border-b">
                      <th className="p-3">Kullanıcı Adı</th>
                      <th className="p-3">Şifre</th>
                      <th className="p-3">Ad Soyad</th>
                      <th className="p-3">Bölüm</th>
                      <th className="p-3">Yetki</th>
                      <th className="p-3 text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-gray-50">
                        <td className="p-3 font-bold" style={{ color: '#002B45' }}>{u.username}</td>
                        <td className="p-3 font-mono font-bold text-teal-700">{u.password}</td>
                        <td className="p-3">{u.full_name}</td>
                        <td className="p-3 text-gray-500">{u.department || '-'}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded font-bold ${u.role === 'admin' ? 'bg-[#002B45] text-white' : 'bg-gray-200 text-gray-700'}`}>
                            {u.role === 'admin' ? 'Admin' : 'Jüri'}
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-2">
                          <button
                            onClick={() => setEditingUser(u)}
                            className="text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 font-bold"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Düzenle
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u.id, u.username)}
                            className="text-red-600 hover:text-red-800 inline-flex items-center gap-1 font-bold"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Sil
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
