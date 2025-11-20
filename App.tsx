import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { PenLine, BookOpen, BarChart2, Loader2, X, Tag as TagIcon, LogOut, User as UserIcon } from 'lucide-react';
import { JournalEntry, Mood, User } from './types';
import { getEntries, saveEntry, deleteEntry, getStats } from './services/storageService';
import { analyzeJournalEntry } from './services/geminiService';
import { getCurrentUser, logout } from './services/authService';
import MoodSelector from './components/MoodSelector';
import EntryCard from './components/EntryCard';
import Statistics from './components/Statistics';
import Auth from './components/Auth';

// --- Components for Pages ---

const CreatePage: React.FC<{ onSave: () => void }> = ({ onSave }) => {
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<Mood>(Mood.Good);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const newTag = tagInput.trim();
      if (newTag && !tags.includes(newTag)) {
        setTags([...tags, newTag]);
        setTagInput('');
      }
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsAnalyzing(true);

    try {
      // 1. Get AI Analysis
      const analysis = await analyzeJournalEntry(content, mood);

      // 2. Create Entry Object
      const newEntry: JournalEntry = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        timestamp: Date.now(),
        content: content,
        mood: mood,
        tags: tags,
        analysis: analysis
      };

      // 3. Save
      saveEntry(newEntry);
      onSave();
      
      // Reset
      setContent('');
      setMood(Mood.Good);
      setTags([]);
      setTagInput('');
    } catch (error) {
      console.error("Error saving entry:", error);
      alert("保存失败，请稍后再试。");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <header className="mb-8 text-center">
        <h2 className="text-2xl font-serif-sc font-bold text-stone-800 mb-2">今天，有哪些值得感恩的事？</h2>
        <p className="text-stone-500 text-sm">记录生活中的微小确幸，是治愈心灵的第一步。</p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white p-6 rounded-3xl shadow-lg shadow-stone-100 border border-stone-50">
          <label className="block text-sm font-bold text-stone-700 mb-4 uppercase tracking-wider text-center">你现在的心情</label>
          <MoodSelector selectedMood={mood} onSelect={setMood} />
          
          <div className="mt-8">
            <label className="block text-sm font-bold text-stone-700 mb-2">记录你的感恩时刻</label>
            <textarea
              className="w-full h-48 p-4 bg-stone-50 rounded-xl border-0 focus:ring-2 focus:ring-sage-400 focus:bg-white transition-all resize-none text-stone-700 placeholder-stone-400 leading-relaxed text-lg"
              placeholder="例如：今天同事帮我带了一杯热咖啡，让我觉得很温暖..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={isAnalyzing}
            />
          </div>

          <div className="mt-6">
            <label className="block text-sm font-bold text-stone-700 mb-2 flex items-center gap-2">
              <TagIcon size={16} className="text-sage-500" />
              标签 (可选)
            </label>
            
            <div className="flex flex-wrap gap-2 mb-3">
              {tags.map(tag => (
                <span key={tag} className="bg-sage-50 text-sage-700 px-3 py-1 rounded-full text-sm flex items-center border border-sage-100 animate-fade-in">
                  #{tag}
                  <button 
                    type="button" 
                    onClick={() => removeTag(tag)} 
                    className="ml-2 text-sage-400 hover:text-red-400 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
            
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              placeholder="添加标签（按回车确认）"
              className="w-full p-3 bg-stone-50 rounded-xl border-0 focus:ring-2 focus:ring-sage-400 focus:bg-white transition-all text-stone-700 placeholder-stone-400"
              disabled={isAnalyzing}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isAnalyzing || !content.trim()}
          className={`
            w-full py-4 rounded-2xl font-bold text-lg text-white shadow-xl flex items-center justify-center gap-2 transition-all transform hover:-translate-y-1
            ${isAnalyzing || !content.trim() ? 'bg-stone-300 cursor-not-allowed' : 'bg-sage-600 hover:bg-sage-700 hover:shadow-sage-200'}
          `}
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="animate-spin" /> 正在进行CBT分析...
            </>
          ) : (
            <>
              <PenLine /> 记录并分析
            </>
          )}
        </button>
      </form>
    </div>
  );
};

const HistoryPage: React.FC = () => {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [stats, setStats] = useState(getStats());

  const loadData = () => {
    setEntries(getEntries());
    setStats(getStats());
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = (id: string) => {
    if (window.confirm("确定要删除这条日记吗？")) {
      deleteEntry(id);
      loadData();
    }
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <Statistics stats={stats} />
      
      <h3 className="text-xl font-serif-sc font-bold text-stone-800 mb-6">过往日记</h3>
      
      {entries.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-stone-100 border-dashed">
          <BookOpen size={48} className="mx-auto text-stone-300 mb-4" />
          <p className="text-stone-500">还没有日记，开始记录第一篇吧！</p>
        </div>
      ) : (
        <div className="space-y-6">
          {entries.map(entry => (
            <EntryCard key={entry.id} entry={entry} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
};

const Navigation = () => {
  const location = useLocation();
  
  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-white/90 backdrop-blur-md px-6 py-3 rounded-full shadow-2xl shadow-stone-200 border border-stone-100 flex gap-8 z-50">
      <Link to="/" className={`flex flex-col items-center gap-1 transition-colors ${isActive('/') ? 'text-sage-600' : 'text-stone-400 hover:text-stone-600'}`}>
        <PenLine size={24} strokeWidth={isActive('/') ? 2.5 : 2} />
        <span className="text-[10px] font-bold">记录</span>
      </Link>
      <Link to="/history" className={`flex flex-col items-center gap-1 transition-colors ${isActive('/history') ? 'text-sage-600' : 'text-stone-400 hover:text-stone-600'}`}>
        <BookOpen size={24} strokeWidth={isActive('/history') ? 2.5 : 2} />
        <span className="text-[10px] font-bold">回顾</span>
      </Link>
    </nav>
  );
};

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentUser = getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }
    setLoading(false);
  }, []);

  const handleLogout = () => {
    if (window.confirm('确定要退出登录吗？')) {
      logout();
      setUser(null);
    }
  };

  // Simple key check
  if (!process.env.API_KEY) {
    return (
      <div className="flex h-screen items-center justify-center bg-paper p-4 text-center">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md">
          <h1 className="text-2xl font-bold text-red-500 mb-4">Configuration Error</h1>
          <p className="text-stone-600">Please provide a valid <code className="bg-stone-100 px-2 py-1 rounded">API_KEY</code> in the environment variables to use the Gemini API features.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-paper">
        <Loader2 className="animate-spin text-sage-600" size={32} />
      </div>
    );
  }

  if (!user) {
    return <Auth onLogin={(u) => setUser(u)} />;
  }

  return (
    <HashRouter>
      <div className="min-h-screen bg-paper pb-32 font-sans">
        {/* Header */}
        <div className="pt-12 pb-6 px-6 max-w-2xl mx-auto flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-serif-sc font-bold text-sage-800 tracking-tight">心田日记</h1>
            <p className="text-sage-600 text-sm mt-1">MindGarden · 耕耘内心的平静</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs text-stone-400 font-bold uppercase">Welcome</p>
              <p className="text-sm font-bold text-stone-700">{user.nickname}</p>
            </div>
            <button 
              onClick={handleLogout}
              className="w-10 h-10 rounded-full bg-white border border-stone-200 flex items-center justify-center text-stone-400 hover:text-red-400 hover:border-red-200 transition-colors shadow-sm"
              title="退出登录"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {/* Main Content */}
        <main className="px-6">
          <Routes>
            <Route path="/" element={<CreatePage onSave={() => window.location.hash = '#/history'} />} />
            <Route path="/history" element={<HistoryPage />} />
          </Routes>
        </main>

        {/* Bottom Navigation */}
        <Navigation />
      </div>
    </HashRouter>
  );
}

export default App;