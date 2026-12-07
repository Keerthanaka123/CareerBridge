import React, { useEffect, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const MyDownloadsPage = () => {
  const toast = useToast();
  const [downloads, setDownloads] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/academy/my-downloads'), api.get('/academy/resources')])
      .then(([dlRes, allRes]) => {
        setDownloads(dlRes.data.downloads || []);
        setResources(allRes.data.resources || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const downloadFile = async (resource) => {
    try {
      const res = await api.get(`/academy/resources/${resource._id}/download`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', resource.originalName || 'notes.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Downloaded ${resource.originalName}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to download PDF.');
    }
  };

  return (
    <DashboardLayout
      title="My Downloads & PDF Library"
      subtitle="Access your downloaded study notes and available Learning Academy PDFs"
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <Card>
            <h2 className="text-base font-bold text-navy-900 mb-4">Available Study Note PDFs</h2>
            {resources.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No PDF resources uploaded yet"
                description="Administrators can upload PDF guides from the Admin Portal."
              />
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {resources.map((r) => (
                  <div
                    key={r._id}
                    className="p-4 rounded-xl bg-ivory-50 border border-ivory-200 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-navy-900 truncate">{r.title}</p>
                      <p className="text-xs text-charcoal-500">
                        Module: {r.module?.title} · {(r.fileSize / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    <Button variant="gold" size="sm" onClick={() => downloadFile(r)}>
                      <Download className="w-4 h-4" /> Download
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-base font-bold text-navy-900 mb-4">Download History</h2>
            {downloads.length === 0 ? (
              <p className="text-sm text-charcoal-500">You have not downloaded any PDFs yet.</p>
            ) : (
              <div className="space-y-2.5">
                {downloads.map((d, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-ivory-50 border border-ivory-200 flex items-center justify-between text-sm"
                  >
                    <div>
                      <p className="font-semibold text-navy-900">{d.resource.title}</p>
                      <p className="text-xs text-charcoal-500">
                        Downloaded {new Date(d.downloadedAt).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => downloadFile(d.resource)}>
                      Re-download
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
};

export default MyDownloadsPage;
