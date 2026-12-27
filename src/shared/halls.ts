import { quill,temple } from '@myaiworld/assets/branding'
import { Landmark,MessagesSquare } from 'lucide-react'
export const halls = [
  { path: '/forum', key: 'forum', icon: MessagesSquare, art: quill },
  { path: '/project', key: 'project', icon: Landmark, art: temple },
] as const
