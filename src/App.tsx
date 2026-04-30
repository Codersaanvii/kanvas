import { BrowserRouter as Router, Routes, Route, Navigate} from'react-router-dom';
import Layout from'./components/Layout';
import Login from'./pages/Login';
import Dashboard from'./pages/Dashboard';
import Kanban from'./pages/Kanban';
import Profile from'./pages/Profile';
import MyNotes from'./pages/MyNotes';
import NotebookEditor from'./pages/NotebookEditor';
import { TimerProvider} from'./context/TimerContext';
import { UserProvider } from './context/UserContext';
import FloatingTimerPill from'./components/FloatingTimerPill';

function App() {
 return (
 <UserProvider>
 <TimerProvider>
 <div className=" min-h-screen">
 <Router>
 <Routes>
 <Route path="/login" element={<Login />} />
 <Route path="/" element={<Layout />}>
 <Route index element={<Navigate to="/dashboard" replace />} />
 <Route path="dashboard" element={<Dashboard />} />
 <Route path="tasks" element={<Kanban />} />
 <Route path="notes" element={<MyNotes />} />
 <Route path="notes/:id" element={<NotebookEditor />} />
 <Route path="profile" element={<Profile />} />
 {/* Fallback for other sidebar items */}
 <Route path="*" element={<div className="p-8">Work in progress</div>} />
 </Route>
 </Routes>
 <FloatingTimerPill />
 </Router>
 </div>
 </TimerProvider>
 </UserProvider>
 );
}

export default App;
