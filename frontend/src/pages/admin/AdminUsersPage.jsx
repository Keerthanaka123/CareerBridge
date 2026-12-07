import React, { useEffect, useState } from 'react';
import { Search, UserPlus } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const AdminUsersPage = () => {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('all');
  const [adminModal, setAdminModal] = useState(false);
  const [newAdmin, setNewAdmin] = useState({ fullName: '', email: '', phone: '', password: '' });

  const loadUsers = () => {
    setLoading(true);
    api
      .get('/admin/users', { params: { role, search } })
      .then((res) => setUsers(res.data.users || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUsers();
  }, [role, search]);

  const toggleActive = async (id) => {
    try {
      const res = await api.patch(`/admin/users/${id}/toggle-active`);
      toast.success(res.data.message);
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users/create-admin', newAdmin);
      toast.success('Authorized administrator created!');
      setAdminModal(false);
      setNewAdmin({ fullName: '', email: '', phone: '', password: '' });
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to create admin.');
    }
  };

  return (
    <DashboardLayout title="Student & User Management" subtitle="Search, filter, activate/deactivate accounts, or add authorized admins">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-3 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full pl-10 pr-3 py-2 rounded-xl border border-ivory-300 bg-white text-sm"
              />
            </div>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-ivory-300 bg-white text-sm"
            >
              <option value="all">All Roles</option>
              <option value="student">Students</option>
              <option value="mentor">Mentors</option>
              <option value="admin">Admins</option>
            </select>
          </div>
          <Button variant="gold" size="sm" onClick={() => setAdminModal(true)}>
            <UserPlus className="w-4 h-4" /> Add Authorized Admin
          </Button>
        </div>

        <Card padding="p-4">
          {loading ? (
            <LoadingSpinner />
          ) : (
            <Table
              columns={[
                { key: 'fullName', label: 'Name', render: (u) => <span className="font-semibold">{u.fullName}</span> },
                { key: 'email', label: 'Email' },
                { key: 'phone', label: 'Phone' },
                {
                  key: 'role',
                  label: 'Role',
                  render: (u) => <Badge tone={u.role === 'admin' ? 'gold' : 'navy'}>{u.role}</Badge>,
                },
                {
                  key: 'isActive',
                  label: 'Status',
                  render: (u) => (
                    <Badge tone={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                  ),
                },
                {
                  key: 'actions',
                  label: 'Action',
                  render: (u) =>
                    u.role !== 'admin' && (
                      <Button variant="outline" size="sm" onClick={() => toggleActive(u._id)}>
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    ),
                },
              ]}
              data={users}
            />
          )}
        </Card>
      </div>

      <Modal isOpen={adminModal} onClose={() => setAdminModal(false)} title="Create Authorized Administrator">
        <form onSubmit={handleCreateAdmin} className="space-y-4">
          <Input
            label="Full Name"
            value={newAdmin.fullName}
            onChange={(e) => setNewAdmin({ ...newAdmin, fullName: e.target.value })}
            required
          />
          <Input
            label="Email Address"
            type="email"
            value={newAdmin.email}
            onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
            required
          />
          <Input
            label="Indian Phone Number"
            value={newAdmin.phone}
            onChange={(e) => setNewAdmin({ ...newAdmin, phone: e.target.value })}
            placeholder="+919876501234"
            required
          />
          <Input
            label="Initial Password (8+ chars)"
            type="password"
            value={newAdmin.password}
            onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
            required
          />
          <Button type="submit" variant="gold" className="w-full">
            Create Admin Account
          </Button>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default AdminUsersPage;
