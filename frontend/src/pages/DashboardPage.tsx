import { useNavigate } from '@tanstack/react-router';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useI18n } from '../hooks/useI18n';
import { ClipboardList, Users, BarChart3, BookOpen } from 'lucide-react';
import DraftPermanenceNotice from '../components/deployment/DraftPermanenceNotice';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { t } = useI18n();

  const quickActions = [
    {
      title: t('takeAttendance'),
      description: t('takeAttendanceDesc'),
      icon: ClipboardList,
      path: '/attendance',
      color: 'bg-gradient-to-br from-amber-500 to-orange-500',
    },
    {
      title: t('manageStudents'),
      description: t('manageStudentsDesc'),
      icon: Users,
      path: '/students',
      color: 'bg-gradient-to-br from-orange-500 to-red-500',
    },
    {
      title: t('viewReports'),
      description: t('viewReportsDesc'),
      icon: BarChart3,
      path: '/reports',
      color: 'bg-gradient-to-br from-red-500 to-pink-500',
    },
    {
      title: t('manageClasses'),
      description: t('manageClassesDesc'),
      icon: BookOpen,
      path: '/classes',
      color: 'bg-gradient-to-br from-pink-500 to-purple-500',
    },
  ];

  return (
    <div className="space-y-8 pb-20 md:pb-8">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-red-500 p-8 text-white shadow-xl md:p-12">
        <div className="relative z-10">
          <h1 className="mb-2 text-4xl font-bold md:text-5xl">
            {t('welcomeTo')}
          </h1>
          <h2 className="mb-6 text-3xl font-semibold md:text-4xl">
            {t('sunShineAcademy')}
          </h2>
          <p className="max-w-2xl text-lg text-white/90 md:text-xl">
            Streamline your school's attendance management with our easy-to-use system
          </p>
        </div>
        <div className="absolute right-0 top-0 h-full w-1/2 opacity-10">
          <img
            src="/assets/generated/sun-shine-academy-logo.dim_512x512.png"
            alt=""
            className="h-full w-full object-contain"
          />
        </div>
      </div>

      {/* Data Persistence Notice */}
      <DraftPermanenceNotice />

      {/* Quick Actions */}
      <div>
        <h3 className="mb-6 text-2xl font-bold text-gray-900 dark:text-white">
          {t('quickActions')}
        </h3>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Card
                key={action.path}
                className="group cursor-pointer transition-all hover:shadow-lg"
                onClick={() => navigate({ to: action.path })}
              >
                <CardHeader>
                  <div
                    className={`mb-4 inline-flex h-14 w-14 items-center justify-center rounded-xl ${action.color} text-white shadow-lg transition-transform group-hover:scale-110`}
                  >
                    <Icon className="h-7 w-7" />
                  </div>
                  <CardTitle className="text-xl">{action.title}</CardTitle>
                  <CardDescription className="text-base">
                    {action.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="ghost" className="w-full justify-start p-0 text-primary">
                    {t('getStarted')}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
