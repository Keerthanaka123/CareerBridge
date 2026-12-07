import React from 'react';
import { Star, Briefcase, Clock, ArrowRight } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import Button from '../common/Button';
import { resolveAssetUrl } from '../../services/api';

const MentorCard = ({ mentor, onBook }) => {
  const activeServices = (mentor.services || []).filter((s) => s.isActive);
  const minPrice = activeServices.length
    ? Math.min(...activeServices.map((s) => s.price))
    : null;

  return (
    <Card hover className="flex flex-col justify-between h-full">
      <div>
        <div className="flex items-start gap-3.5 mb-4">
          {mentor.user?.avatar ? (
            <img
              src={resolveAssetUrl(mentor.user.avatar)}
              alt={mentor.user.fullName}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-gold-400/50 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl navy-gradient text-gold-400 font-bold text-lg flex items-center justify-center shrink-0">
              {mentor.user?.fullName?.charAt(0)?.toUpperCase() || 'M'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-navy-900 truncate">{mentor.user?.fullName}</h3>
            <p className="text-xs font-medium text-charcoal-700 truncate">
              {mentor.title} {mentor.company ? `@ ${mentor.company}` : ''}
            </p>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-gold-600">
                <Star className="w-3.5 h-3.5 fill-gold-400 text-gold-500" />
                {mentor.averageRating ? mentor.averageRating.toFixed(1) : 'New'} ({mentor.totalReviews || 0})
              </span>
              <span className="text-xs text-charcoal-500 inline-flex items-center gap-1">
                <Briefcase className="w-3 h-3" /> {mentor.experienceYears} yrs
              </span>
            </div>
          </div>
        </div>

        <p className="text-sm text-charcoal-500 line-clamp-2 mb-3">{mentor.bio}</p>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {(mentor.expertise || []).slice(0, 4).map((skill) => (
            <Badge key={skill} tone="navy">
              {skill}
            </Badge>
          ))}
        </div>
      </div>

      <div className="pt-3 border-t border-ivory-200 flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-charcoal-500">Starting from</p>
          <p className="text-sm font-bold text-navy-900">
            {minPrice === null ? 'Custom' : minPrice === 0 ? 'Free Session' : `₹${minPrice}`}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-emerald-700 font-medium inline-flex items-center gap-1 mb-1">
            <Clock className="w-3 h-3" /> {(mentor.availabilitySlots || []).length} weekly slots
          </p>
          <div>
            <Button variant="gold" size="sm" onClick={() => onBook(mentor)}>
              <span>Book Session</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default MentorCard;
