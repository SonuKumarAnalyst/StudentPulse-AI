import {
  Activity,
  BookOpen,
  BrainCircuit,
  ChartNoAxesCombined,
  CircleUserRound,
  FolderKanban,
  Goal,
  House,
  Layers3,
  Settings2,
} from 'lucide-react'

export const navigationItems = [
  { label: 'Overview', path: '/app', icon: House },
  { label: 'My Profile', path: '/profile', icon: CircleUserRound },
  { label: 'Academic Analysis', path: '/academics', icon: BookOpen },
  { label: 'Skill Gap Analysis', path: '/skills', icon: Layers3 },
  { label: 'Career Roadmap', path: '/roadmap', icon: Goal },
  { label: 'Projects & Certifications', path: '/projects', icon: FolderKanban },
  { label: 'Interview Preparation', path: '/interviews', icon: Activity },
  { label: 'Progress Tracking', path: '/progress', icon: ChartNoAxesCombined },
  { label: 'Career Twin', path: '/career-twin', icon: BrainCircuit },
  { label: 'Settings', path: '/settings', icon: Settings2 },
]

export const navigationByPath = Object.fromEntries(navigationItems.map((item) => [item.path, item]))

