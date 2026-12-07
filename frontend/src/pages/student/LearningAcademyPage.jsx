import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, BookOpen } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import ModuleCard from '../../components/cards/ModuleCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

const LearningAcademyPage = ({ publicMode = false }) => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [modules, setModules] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/academy/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (selectedCategory) params.category = selectedCategory;
    if (difficulty) params.difficulty = difficulty;
    if (search.trim()) params.search = search.trim();

    api
      .get('/academy/modules', { params })
      .then((res) => setModules(res.data.modules || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedCategory, difficulty, search]);

  const handleOpenModule = (mod) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    navigate(`/student/academy/${mod._id}`);
  };

  const content = (
    <div className="space-y-6">
      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCategory('')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
            selectedCategory === ''
              ? 'bg-navy-900 text-gold-400 border-navy-900'
              : 'bg-white text-navy-900 border-ivory-300 hover:border-gold-400'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat._id}
            onClick={() => setSelectedCategory(cat._id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
              selectedCategory === cat._id
                ? 'bg-navy-900 text-gold-400 border-navy-900'
                : 'bg-white text-navy-900 border-ivory-300 hover:border-gold-400'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Search & Difficulty Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search modules by topic or keyword..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-ivory-300 bg-white text-sm focus:outline-none focus:border-navy-800"
          />
        </div>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-ivory-300 bg-white text-sm focus:outline-none focus:border-navy-800"
        >
          <option value="">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading Learning Academy modules..." />
      ) : modules.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No matching modules found"
          description="Try clearing your search or selecting another category."
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modules.map((mod) => (
            <ModuleCard key={mod._id} module={mod} onOpen={handleOpenModule} />
          ))}
        </div>
      )}
    </div>
  );

  if (publicMode || !isAuthenticated || user?.role !== 'student') {
    return (
      <div className="min-h-screen flex flex-col bg-ivory-100">
        <PublicNavbar />
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10">
          <div className="mb-8">
            <h1 className="font-serif text-3xl font-bold text-navy-900">CareerBridge Learning Academy</h1>
            <p className="text-charcoal-600 mt-1">
              Explore structured study modules, examples, formulas, and downloadable PDF notes.
            </p>
          </div>
          {content}
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <DashboardLayout
      title="Learning Academy"
      subtitle="Master concepts with structured lessons and downloadable PDF guides"
    >
      {content}
    </DashboardLayout>
  );
};

export default LearningAcademyPage;
