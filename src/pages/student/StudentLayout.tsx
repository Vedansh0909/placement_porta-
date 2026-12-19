import React from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  CalendarCheck,
  Code2,
  FileCheck2,
  FileText,
  FolderGit2,
  Gift,
  LayoutDashboard,
  User,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { PortalShell, SidebarNavItem } from '@/components/layout/PortalShell';

export const StudentLayout: React.FC<{
  children: React.ReactNode;
  rightPanel?: React.ReactNode;
}> = ({ children, rightPanel }) => {
  const { currentUser } = useAuth();
  const { dataset } = useDemoData();

  const student = dataset.students.find((s) => s.userId === currentUser?.id);
  const unreadNotifs = dataset.notifications.filter(
    (n) => (n.recipientUserId === currentUser?.id || n.recipientUserId === 'ALL') && !n.isRead
  ).length;
  const pendingOffers = student
    ? dataset.offers.filter((o) => o.studentId === student.id && o.status === 'Released').length
    : 0;
  const upcomingInterviews = student
    ? dataset.interviews.filter((i) => i.studentId === student.id && i.status === 'Scheduled')
        .length
    : 0;

  const navItems: SidebarNavItem[] = [
    { to: '/student/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { to: '/student/profile', label: 'My Profile', icon: <User className="h-4 w-4" /> },
    { to: '/student/academics', label: 'Academics', icon: <BookOpen className="h-4 w-4" /> },
    { to: '/student/skills', label: 'Skills', icon: <Code2 className="h-4 w-4" /> },
    { to: '/student/projects', label: 'Projects', icon: <FolderGit2 className="h-4 w-4" /> },
    { to: '/student/certifications', label: 'Certifications', icon: <Award className="h-4 w-4" /> },
    { to: '/student/resume', label: 'Resume', icon: <FileText className="h-4 w-4" /> },
    { to: '/student/jobs', label: 'Jobs & Internships', icon: <Briefcase className="h-4 w-4" /> },
    { to: '/student/applications', label: 'Applications', icon: <FileCheck2 className="h-4 w-4" /> },
    {
      to: '/student/interviews',
      label: 'Interviews',
      icon: <CalendarCheck className="h-4 w-4" />,
      badge: upcomingInterviews,
    },
    {
      to: '/student/offers',
      label: 'Offers',
      icon: <Gift className="h-4 w-4" />,
      badge: pendingOffers,
    },
    {
      to: '/student/notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: unreadNotifs,
    },
  ];

  return (
    <PortalShell
      navItems={navItems}
      rightPanel={rightPanel}
      brandSubtitle="Student Placement & Career Portal"
      headerVariant="student"
      notificationsPath="/student/notifications"
    >
      {children}
    </PortalShell>
  );
};
