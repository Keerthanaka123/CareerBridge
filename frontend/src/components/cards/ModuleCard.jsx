import React from 'react';
import { Clock, BookOpen, Lock, ArrowRight } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import ProgressBar from '../common/ProgressBar';
import Button from '../common/Button';

const ModuleCard = ({ module, onOpen }) => {
  const completion = module.progress?.completionPercentage || 0;
  return (
    <Card hover className="flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <Badge tone="navy">{module.category?.name || 'Module'}</Badge>
          <div className="flex items-center gap-1.5">
            {module.isPremium ? (
              <Badge tone="gold">
                <Lock className="w-3 h-3" /> ₹{module.price}
              </Badge>
            ) : (
              <Badge tone="green">Free</Badge>
            )}
          </div>
        </div>

        <h3 className="text-base font-bold text-navy-900 leading-snug mb-2">{module.title}</h3>
        <p className="text-sm text-charcoal-500 line-clamp-2 mb-4">{module.shortDescription}</p>
      </div>

      <div className="space-y-3 pt-3 border-t border-ivory-200">
        <div className="flex items-center justify-between text-xs text-charcoal-500">
          <span className="inline-flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-navy-800" /> {module.lessonCount || 0} Lessons
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-gold-600" /> {module.estimatedDuration}
          </span>
          <Badge tone="slate">{module.difficulty}</Badge>
        </div>

        {module.progress && <ProgressBar value={completion} label="Progress" />}

        <Button variant="primary" size="sm" className="w-full" onClick={() => onOpen(module)}>
          <span>{completion > 0 ? 'Continue Learning' : 'Open Module'}</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
};

export default ModuleCard;
