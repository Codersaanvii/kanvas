import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, MoreHorizontal, Plus, Trash2, 
  Bold, Italic, Underline, Heading1, Heading2, 
  List, ListOrdered, Minus, RemoveFormatting, Download
} from 'lucide-react';

type NotebookPage = {
  id: string;
  notebookId: string;
  pageNumber: number;
  title: string;
  content: string;
  updatedAt: string;
};

// Dummy fetch wrapper for Notebook metadata
const MOCK_NOTEBOOK = {
  id: '1',
  title: 'Lecture Notes',
  color: '#006D5B'
};

const MOCK_PAGES: NotebookPage[] = [
  { id: 'p1', notebookId: '1', pageNumber: 1, title: 'Introduction', content: '<h1>Introduction</h1><p>Welcome to the first lecture...</p>', updatedAt: new Date().toISOString() },
  { id: 'p2', notebookId: '1', pageNumber: 2, title: 'Chapter 1', content: '<h2>Chapter 1</h2><p>Here we discuss...</p>', updatedAt: new Date().toISOString() },
];

const COLORS = ['#006D5B', '#3A8F7B', '#52C1A3', '#F19A5C', '#D66567', '#C9D6A5', '#c084fc'];

export default function NotebookEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [notebook, setNotebook] = useState(MOCK_NOTEBOOK);
  const [pages, setPages] = useState<NotebookPage[]>(MOCK_PAGES);
  const [activePageId, setActivePageId] = useState<string>(MOCK_PAGES[0]?.id || '');
  
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState(notebook.title);
  
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const editorRef = useRef<HTMLDivElement>(null);
  const [wordCount, setWordCount] = useState(0);

  const activePage = pages.find(p => p.id === activePageId);

  // Debounced auto-save
  const [saveTimer, setSaveTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const handleContentChange = useCallback((html: string) => {
    // 1. Update local state immediately for UI
    setPages(prev => prev.map(p => p.id === activePageId ? { ...p, content: html } : p));
    
    // 2. Count words
    const text = editorRef.current?.innerText || '';
    const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
    setWordCount(words);

    // 3. Debounce save
    if (saveTimer) clearTimeout(saveTimer);
    const timer = setTimeout(() => {
      // TODO: supabase.from('notebook_pages').update({ content: html }).eq('id', activePageId)
      console.log('Saved to Supabase:', html.substring(0, 20) + '...');
    }, 800);
    setSaveTimer(timer);
  }, [activePageId, saveTimer]);

  useEffect(() => {
    // When active page changes, update editor content and word count
    if (editorRef.current && activePage) {
      if (editorRef.current.innerHTML !== activePage.content) {
        editorRef.current.innerHTML = activePage.content;
      }
      const text = editorRef.current.innerText || '';
      const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
      setWordCount(words);
    }
  }, [activePageId, activePage]);

  // Toolbar Actions
  const format = (cmd: string, value?: string) => {
    document.execCommand(cmd, false, value);
    editorRef.current?.focus();
    if (editorRef.current) {
      handleContentChange(editorRef.current.innerHTML);
    }
  };

  const handleAddPage = () => {
    const newPage: NotebookPage = {
      id: crypto.randomUUID(),
      notebookId: id!,
      pageNumber: pages.length + 1,
      title: `Page ${pages.length + 1}`,
      content: `<h1>Page ${pages.length + 1}</h1><p><br></p>`,
      updatedAt: new Date().toISOString()
    };
    // TODO: supabase insert
    setPages([...pages, newPage]);
    setActivePageId(newPage.id);
  };

  const handleDeletePage = (pageId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (pages.length <= 1) return; // Prevent deleting last page
    const newPages = pages.filter(p => p.id !== pageId);
    setPages(newPages);
    if (activePageId === pageId) {
      setActivePageId(newPages[0].id);
    }
    // TODO: supabase delete
  };

  const downloadText = () => {
    if (!activePage) return;
    const text = editorRef.current?.innerText || '';
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${notebook.title} - ${activePage.title}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setShowMenu(false);
  };

  return (
    <div className="flex flex-col h-screen bg-white overflow-hidden">
      {/* Top Bar */}
      <header className="h-14 bg-white border-b border-stone-200 flex items-center justify-between px-4 flex-shrink-0 z-10">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/notes')}
            className="p-1.5 rounded-lg text-stone-500 hover:text-[#006D5B] hover:bg-[#006D5B]/5 transition-colors"
          >
            <ArrowLeft size={18} />
          </button>
          
          {isEditingTitle ? (
            <input
              type="text"
              autoFocus
              value={editTitle}
              onChange={e => setEditTitle(e.target.value)}
              onBlur={() => {
                setIsEditingTitle(false);
                setNotebook(prev => ({ ...prev, title: editTitle }));
                // TODO: supabase update notebook title
              }}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  setIsEditingTitle(false);
                  setNotebook(prev => ({ ...prev, title: editTitle }));
                }
              }}
              className="text-sm font-bold text-stone-800 bg-transparent border-b border-[#006D5B] outline-none w-48"
            />
          ) : (
            <h1 
              onClick={() => setIsEditingTitle(true)}
              className="text-sm font-bold text-stone-800 cursor-pointer hover:text-[#006D5B] transition-colors"
            >
              {notebook.title}
            </h1>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* Color Picker relative container */}
          <div className="relative">
            <button 
              onClick={() => setShowColorPicker(!showColorPicker)}
              className="w-5 h-5 rounded-full border-2 border-white shadow-sm transition-transform hover:scale-110"
              style={{ backgroundColor: notebook.color }}
            />
            {showColorPicker && (
              <div className="absolute right-0 top-8 bg-white p-2 rounded-xl shadow-lg border border-stone-200 flex gap-2 z-20">
                {COLORS.map(c => (
                  <button 
                    key={c}
                    onClick={() => {
                      setNotebook(prev => ({ ...prev, color: c }));
                      setShowColorPicker(false);
                      // TODO: supabase update notebook color
                    }}
                    className="w-6 h-6 rounded-full border-2 border-transparent hover:border-stone-300 transition-transform hover:scale-110"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <button 
              onClick={() => setShowMenu(!showMenu)}
              className="p-1.5 rounded-lg text-stone-500 hover:text-[#006D5B] hover:bg-[#006D5B]/5 transition-colors"
            >
              <MoreHorizontal size={18} />
            </button>
            {showMenu && (
              <div className="absolute right-0 top-8 bg-white rounded-xl shadow-lg border border-stone-200 py-1.5 px-2 w-40 z-20">
                <button 
                  onClick={() => { setIsEditingTitle(true); setShowMenu(false); }}
                  className="w-full text-left px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-[#006D5B]/5 hover:text-[#006D5B] rounded-lg mb-1 transition-colors"
                >
                  Rename Notebook
                </button>
                <button 
                  onClick={downloadText}
                  className="w-full text-left flex items-center justify-between px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-[#006D5B]/5 hover:text-[#006D5B] rounded-lg mb-1 transition-colors"
                >
                  Export Page <Download size={12}/>
                </button>
                <button 
                  className="w-full text-left px-3 py-1.5 text-xs font-semibold text-[#D66567] hover:bg-red-50 rounded-lg transition-colors"
                >
                  Delete Notebook
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-[200px] bg-stone-50 border-r border-stone-200 flex flex-col flex-shrink-0">
          <div className="p-3 text-xs font-bold text-stone-500 uppercase tracking-wider">
            Pages
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {pages.map(page => {
              const isActive = page.id === activePageId;
              const previewText = page.content.replace(/<[^>]*>?/gm, '').substring(0, 30) || 'Empty page';
              return (
                <div 
                  key={page.id}
                  onClick={() => setActivePageId(page.id)}
                  className={`group relative px-4 py-3 cursor-pointer transition-colors border-l-2 ${
                    isActive 
                      ? 'bg-white border-l-[#006D5B]' 
                      : 'border-l-transparent hover:bg-stone-100'
                  }`}
                >
                  <div className={`text-sm font-bold ${isActive ? 'text-[#006D5B]' : 'text-stone-800'}`}>
                    {page.title}
                  </div>
                  <div className={`text-xs font-medium truncate mt-0.5 ${isActive ? 'text-stone-500' : 'text-stone-500'}`}>
                    {previewText}
                  </div>
                  
                  {pages.length > 1 && (
                    <button 
                      onClick={(e) => handleDeletePage(page.id, e)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-[#D66567] opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <div className="p-4 border-t border-stone-200 bg-white">
            <button 
              onClick={handleAddPage}
              className="flex items-center gap-2 text-sm font-semibold text-[#006D5B] hover:text-[#3A8F7B] transition-colors w-full"
            >
              <Plus size={16} /> Add Page
            </button>
          </div>
        </aside>

        {/* Editor Area */}
        <main className="flex-1 flex flex-col min-w-0 bg-white relative">
          
          {/* Minimal Toolbar */}
          <div className="sticky top-0 bg-white border-b border-stone-200 px-8 py-2 flex items-center gap-1 z-10 flex-wrap">
            <button onClick={() => format('bold')} className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 hover:bg-[#006D5B]/10 hover:text-[#006D5B] transition-colors"><Bold size={16}/></button>
            <button onClick={() => format('italic')} className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 hover:bg-[#006D5B]/10 hover:text-[#006D5B] transition-colors"><Italic size={16}/></button>
            <button onClick={() => format('underline')} className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 hover:bg-[#006D5B]/10 hover:text-[#006D5B] transition-colors"><Underline size={16}/></button>
            
            <div className="w-px h-5 bg-stone-200 mx-1" />
            
            <button onClick={() => format('formatBlock', 'H1')} className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 hover:bg-[#006D5B]/10 hover:text-[#006D5B] transition-colors"><Heading1 size={16}/></button>
            <button onClick={() => format('formatBlock', 'H2')} className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 hover:bg-[#006D5B]/10 hover:text-[#006D5B] transition-colors"><Heading2 size={16}/></button>
            
            <div className="w-px h-5 bg-stone-200 mx-1" />

            <button onClick={() => format('insertUnorderedList')} className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 hover:bg-[#006D5B]/10 hover:text-[#006D5B] transition-colors"><List size={16}/></button>
            <button onClick={() => format('insertOrderedList')} className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 hover:bg-[#006D5B]/10 hover:text-[#006D5B] transition-colors"><ListOrdered size={16}/></button>
            
            <div className="w-px h-5 bg-stone-200 mx-1" />

            <button onClick={() => format('insertHorizontalRule')} className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 hover:bg-[#006D5B]/10 hover:text-[#006D5B] transition-colors"><Minus size={16}/></button>
            <button onClick={() => format('removeFormat')} className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 hover:bg-[#006D5B]/10 hover:text-[#006D5B] transition-colors"><RemoveFormatting size={16}/></button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar relative">
            <div 
              ref={editorRef}
              contentEditable
              onInput={(e) => handleContentChange(e.currentTarget.innerHTML)}
              className="w-full max-w-[800px] mx-auto p-8 outline-none text-stone-800 text-base leading-relaxed font-medium min-h-full"
            />
          </div>
          
          <div className="absolute bottom-4 right-6 text-xs font-semibold text-stone-500 bg-white border border-stone-200 px-2 py-1 rounded-lg shadow-sm">
            {wordCount} words
          </div>
        </main>
      </div>
    </div>
  );
}
