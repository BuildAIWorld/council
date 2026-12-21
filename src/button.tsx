// Adapted from the shadcn/ui Button for Council navigation.
import type { ComponentProps } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from './utils'

const buttonVariants = cva(
  'portal',
  {
    variants: {
      variant: {
        default: 'project',
        outline: 'forum',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export function Button({ asChild, variant, className, ...props }: ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : 'button'
  return <Component data-slot="button" className={cn(buttonVariants({ variant }), className)} {...props} />
}
