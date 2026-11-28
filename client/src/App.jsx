import { Routes, Route, Link } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Landing from './pages/Landing.jsx';
import Auth from './pages/Auth.jsx';
import Marketplace from './pages/Marketplace.jsx';
import PostTask from './pages/PostTask.jsx';
import TaskDetail from './pages/TaskDetail.jsx';
import ClientDashboard from './pages/ClientDashboard.jsx';
import FreelancerDashboard from './pages/FreelancerDashboard.jsx';
import Workspace from './pages/Workspace.jsx';
import WalletPage from './pages/WalletPage.jsx';
import AdminDisputes from './pages/AdminDisputes.jsx';

const NotFound = () => (
  <div className="py-24 text-center">
    <h1 className="text-3xl font-extrabold">Page not found</h1>
    <Link to="/" className="btn-primary mt-4">Back to home</Link>
  </div>
);

export default function App() {
  const guard = (el, admin) => <ProtectedRoute admin={admin}>{el}</ProtectedRoute>;
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/tasks/:id" element={<TaskDetail />} />
          <Route path="/post-task" element={guard(<PostTask />)} />
          <Route path="/dashboard/client" element={guard(<ClientDashboard />)} />
          <Route path="/dashboard/freelancer" element={guard(<FreelancerDashboard />)} />
          <Route path="/workspace/:id" element={guard(<Workspace />)} />
          <Route path="/wallet" element={guard(<WalletPage />)} />
          <Route path="/admin/disputes" element={guard(<AdminDisputes />, true)} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="border-t border-ink-100 py-6 text-center text-sm text-ink-500">FreelanceHub - payments held in escrow until you approve the work.</footer>
    </>
  );
}
