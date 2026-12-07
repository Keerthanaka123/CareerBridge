import React, { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';

const AdminBookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/bookings')
      .then((res) => setBookings(res.data.bookings || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Booking Management" subtitle="Monitor all student-mentor session bookings">
      <Card padding="p-4">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <Table
            columns={[
              { key: 'serviceTitle', label: 'Service' },
              { key: 'student', label: 'Student', render: (b) => b.student?.fullName },
              { key: 'mentor', label: 'Mentor', render: (b) => b.mentor?.fullName },
              { key: 'date', label: 'Date & Slot', render: (b) => `${b.date} (${b.timeSlot})` },
              { key: 'price', label: 'Price', render: (b) => (b.price === 0 ? 'Free' : `₹${b.price}`) },
              {
                key: 'status',
                label: 'Status',
                render: (b) => (
                  <Badge
                    tone={
                      b.status === 'completed'
                        ? 'green'
                        : b.status === 'confirmed'
                        ? 'navy'
                        : 'amber'
                    }
                  >
                    {b.status}
                  </Badge>
                ),
              },
            ]}
            data={bookings}
          />
        )}
      </Card>
    </DashboardLayout>
  );
};

export default AdminBookingsPage;
