import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

// A trigger styled like the shadcn Select, with a transparent native <select> on top so phones open their own picker.
export function NativeSelect({ value, onChange, options, label, className, disabled, children }: {
  value: string; onChange: (v: string) => void; options: [string, string][]; label?: string
  className?: string; disabled?: boolean; children?: ReactNode
}) {
  return (
    <span className={cn('relative flex h-7 w-fit items-center justify-between gap-1.5 rounded-lg border border-input py-2 pr-2 pl-2.5 text-sm whitespace-nowrap has-[select:focus-visible]:border-ring has-[select:focus-visible]:ring-3 has-[select:focus-visible]:ring-ring/50 dark:bg-input/30 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-4', disabled && 'opacity-50', className)}>
      <span className="flex items-center gap-1.5">{children ?? options.find(o => o[0] === value)?.[1]}</span>
      <ChevronDown className="text-muted-foreground" />
      {/* 16px font stops iOS zooming in on focus; the select itself is invisible */}
      <select aria-label={label} value={value} disabled={disabled} onChange={e => onChange(e.target.value)}
        className="absolute inset-0 cursor-pointer text-base opacity-0 disabled:cursor-not-allowed">
        {options.map(([v, l]) => <option key={v} value={v} hidden={v === ''}>{l}</option>)}
      </select>
    </span>
  )
}
