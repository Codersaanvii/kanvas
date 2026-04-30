import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, MoreHorizontal, Plus } from 'lucide-react';

type Notebook = {
  id: string;
  title: string;
  color: string;
  pages: number;
  updatedAt: string;
};

// TODO: replace with supabase.from('notebooks').select()
const defaultNotebooks: Notebook[] = [
  { id: '1', title: 'Lecture Notes', color: '#006D5B', pages: 3, updatedAt: '2h ago' },
  { id: '2', title: 'Research Ideas', color: '#F19A5C', pages: 1, updatedAt: '1d ago' },
  { id: '3', title: 'To Read', color: '#52C1A3', pages: 2, updatedAt: '3h ago' },
];

const COLORS = ['#006D5B', '#3A8F7B', '#52C1A3', '#F19A5C', '#D66567', '#C9D6A5', '#c084fc'];

export default function MyNotes() {
  const navigate = useNavigate();
  const [notebooks, setNotebooks] = useState<Notebook[]>(defaultNotebooks);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const handleCreateNotebook = () => {
    const randomColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    const newNotebook: Notebook = {
      id: crypto.randomUUID(),
      title: 'New Notebook',
      color: randomColor,
      pages: 1,
      updatedAt: 'Just now'
    };
    // TODO: supabase.from('notebooks').insert(newNotebook)
    setNotebooks(prev => [newNotebook, ...prev]);
  };

  const handleRename = (id: string, newTitle: string) => {
    // TODO: supabase.from('notebooks').update({ title: newTitle }).eq('id', id)
    setNotebooks(prev => prev.map(n => n.id === id ? { ...n, title: newTitle } : n));
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    // TODO: supabase.from('notebooks').delete().eq('id', id)
    setNotebooks(prev => prev.filter(n => n.id !== id));
    setDeleteConfirmId(null);
  };

  return (
    <div className="max-w-[1400px] mx-auto pb-10">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-2xl font-black text-[#006D5B]">My Notes</h1>
          <p className="text-sm text-stone-500 font-medium mt-1">Your personal notebooks</p>
        </div>
        <button 
          onClick={handleCreateNotebook}
          className="bg-[#006D5B] hover:bg-[#3A8F7B] text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 shadow-sm"
        >
          <Plus size={16} /> New Notebook
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {notebooks.map(notebook => (
          <div 
            key={notebook.id}
            onClick={() => navigate(`/notes/${notebook.id}`)}
            className="bg-white rounded-2xl p-5 shadow-sm hover:-translate-y-1 hover:shadow-md transition-all duration-200 cursor-pointer border border-stone-200 flex flex-col group relative"
          >
            {/* Header: Icon + Menu */}
            <div className="flex justify-between items-start mb-4">
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center opacity-90"
                style={{ backgroundColor: `${notebook.color}20`, color: notebook.color }}
              >
                <BookOpen size={20} />
              </div>

              <div className="relative">
                <button 
                  onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(deleteConfirmId === notebook.id ? null : notebook.id); }}
                  className="p-1.5 rounded-lg text-stone-500 hover:text-[#006D5B] hover:bg-[#006D5B]/5 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <MoreHorizontal size={16} />
                </button>
                
                {deleteConfirmId === notebook.id && (
                  <div className="absolute right-0 top-8 bg-white rounded-xl shadow-lg border border-stone-200 py-1.5 px-2 w-32 z-20" onClick={e => e.stopPropagation()}>
                    <button 
                      onClick={() => { setEditTitle(notebook.title); setEditingId(notebook.id); setDeleteConfirmId(null); }}
                      className="w-full text-left px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-[#006D5B]/5 hover:text-[#006D5B] rounded-lg mb-1"
                    >
                      Rename
                    </button>
                    <button 
                      onClick={() => handleDelete(notebook.id)}
                      className="w-full text-left px-3 py-1.5 text-xs font-semibold text-white bg-[#D66567] hover:bg-[#c45558] rounded-lg"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Title */}
            <div className="mb-6 flex-1">
              {editingId === notebook.id ? (
                <input
                  type="text"
                  autoFocus
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  onBlur={() => handleRename(notebook.id, editTitle || 'Untitled')}
                  onKeyDown={e => e.key === 'Enter' && handleRename(notebook.id, editTitle || 'Untitled')}
                  onClick={e => e.stopPropagation()}
                  className="w-full text-lg font-bold text-stone-800 bg-transparent border-b border-[#006D5B] outline-none"
                />
              ) : (
                <h3 
                  className="text-lg font-bold text-stone-800 line-clamp-2"
                  onDoubleClick={(e) => { e.stopPropagation(); setEditTitle(notebook.title); setEditingId(notebook.id); }}
                >
                  {notebook.title}
                </h3>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center text-xs text-stone-500 font-medium">
              <span>{notebook.pages} pages</span>
              <span>Edited {notebook.updatedAt}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
