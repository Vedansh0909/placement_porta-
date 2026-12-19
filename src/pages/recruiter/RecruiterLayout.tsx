import React from 'react';
import {
  Bell,
  Briefcase,
  Building2,
  CalendarClock,
  Kanban,
  LayoutDashboard,
  MessageSquare,
  PlusCircle,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDemoData } from '@/context/DemoDataContext';
import { PortalShell, SidebarNavItem } from '@/components/layout/PortalShell';

export const RecruiterLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const { dataset } = useDemoData();

  const company = dataset.companies.find((c) => c.id === currentUser?.companyId);
  const myDrives = company ? dataset.drives.filter((d) => d.companyId === company.id) : [];
  const myApps = company ? dataset.applications.filter((a) => a.companyId === company.id) : [];
  const shortlistedApps = myApps.filter((a) =>
    ['Shortlisted', 'Technical Interview', 'HR Interview', 'Selected', 'Offer Released'].includes(
      a.status
    )
  );
  const myInterviews = company
    ? dataset.interviews.filter((i) => i.companyId === company.id && i.status === 'Scheduled')
    : [];
  const unreadMessages = dataset.messages.filter(
    (m) => m.recipientUserId === currentUser?.id && !m.isRead
  ).length;
  const unreadNotifs = dataset.notifications.filter(
    (n) => (n.recipientUserId === currentUser?.id || n.recipientUserId === 'ALL') && !n.isRead
  ).length;

  const navItems: SidebarNavItem[] = [
    { to: '/recruiter/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { to: '/recruiter/company', label: 'Company Profile', icon: <Building2 className="h-4 w-4" /> },
    { to: '/recruiter/create-drive', label: 'Post a Job', icon: <PlusCircle className="h-4 w-4" /> },
    {
      to: '/recruiter/drives',
      label: 'Manage Jobs',
      icon: <Briefcase className="h-4 w-4" />,
      badge: myDrives.length,
    },
    {
      to: '/recruiter/applicants',
      label: 'Applications',
      icon: <Users className="h-4 w-4" />,
      badge: myApps.length,
    },
    {
      to: '/recruiter/shortlisted',
      label: 'Shortlisted Students',
      icon: <UserCheck className="h-4 w-4" />,
      badge: shortlistedApps.length,
    },
    {
      to: '/recruiter/interviews',
      label: 'Interview Scheduling',
      icon: <CalendarClock className="h-4 w-4" />,
      badge: myInterviews.length,
    },
    { to: '/recruiter/pipeline', label: 'Recruitment Status', icon: <Kanban className="h-4 w-4" /> },
    {
      to: '/recruiter/messages',
      label: 'Messages',
      icon: <MessageSquare className="h-4 w-4" />,
      badge: unreadMessages,
    },
    {
      to: '/recruiter/notifications',
      label: 'Notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: unreadNotifs,
    },
  ];

  return (
    <PortalShell
      navItems={navItems}
      brandSubtitle="Corporate Recruiter Portal"
      headerVariant="recruiter"
      notificationsPath="/recruiter/notifications"
    >
      {children}
    </PortalShell>
  );
};
