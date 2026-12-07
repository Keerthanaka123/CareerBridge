import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const AdminMentorsPage = () => {
  const toast = useToast();
  const [mentors, setMentors] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadMentors = () => {
    setLoading(true);
    api
      .get('/admin/mentors', { params: { status: statusFilter } })
      .then((res) => setMentors(res.data.mentors || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMentors();
  }, [statusFilter]);

  const handleApproval = async (id, approvalStatus) => {
    try {
      const res = await api.patch(`/admin/mentors/${id}/approval`, { approvalStatus });
      toast.success(res.data.message);
      loadMentors();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    }
  };

  return (
    <DashboardLayout title="Mentor Management" subtitle="Verify mentor applications and manage approvals">
      <div className="space-y-5">
        <div className="flex gap-2">
          {['all', 'pending', 'approved', 'rejected'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize border ${
                statusFilter === s
                  ? 'bg-navy-900 text-gold-400 border-navy-900'
                  : 'bg-white text-navy-900 border-ivory-300'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {mentors.map((m) => (
              <Card key={m._id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-navy-900">{m.user?.fullName}</h3>
                    <p className="text-xs text-charcoal-500">
                      {m.user?.email} · {m.title} {m.company ? `@ ${m.company}` : ''}
                    </p>
                  </div>
                  <Badge
                    tone={
                      m.approvalStatus === 'approved'
                        ? 'green'
                        : m.approvalStatus === 'pending'
                        ? 'amber'
                        : 'red'
                    }
                  >
                    {m.approvalStatus}
                  </Badge>
                </div>

                <p className="text-xs text-charcoal-600">
                  Qualifications: {m.qualifications || '—'} · Experience: {m.experienceYears} yrs
                </p>
                <p className="text-sm text-charcoal-700">{m.bio || 'No bio provided yet.'}</p>

                <div className="flex gap-2 pt-2 border-t border-ivory-200">
                  {m.approvalStatus !== 'approved' && (
                    <Button variant="gold" size="sm" onClick={() => handleApproval(m._id, 'approved')}>
                      <Check className="w-4 h-4" /> Approve
                    </Button>
                  )}
                  {m.approvalStatus !== 'rejected' && (
                    <Button variant="outline" size="sm" onClick={() => handleApproval(m._id, 'rejected')}>
                      <X className="w-4 h-4" /> Reject
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminMentorsPage;
