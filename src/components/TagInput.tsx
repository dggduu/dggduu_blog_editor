import { useState } from 'react'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Typography from '@mui/material/Typography'

interface Props {
  label: string
  value: string[]
  onChange: (v: string[]) => void
  placeholder?: string
  helperText?: string
}

export function TagInput({ label, value, onChange, placeholder, helperText }: Props) {
  const [text, setText] = useState('')

  const commit = () => {
    const v = text.trim()
    if (!v) return
    if (!value.includes(v)) onChange([...value, v])
    setText('')
  }

  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5, ml: 0.25 }}>
        {label}
      </Typography>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 0.5,
          px: 1,
          py: 0.75,
          minHeight: 42,
          borderRadius: '12px',
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: 'action.hover',
          transition: 'border-color .15s',
          '&:focus-within': { borderColor: 'primary.main' },
        }}
      >
        {value.map((v) => (
          <Chip key={v} label={v} size="small" onDelete={() => onChange(value.filter((x) => x !== v))} />
        ))}
        <Box
          component="input"
          value={text}
          placeholder={value.length ? '' : placeholder}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setText(e.target.value)}
          onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              commit()
            } else if (e.key === 'Backspace' && !text && value.length) {
              onChange(value.slice(0, -1))
            }
          }}
          onBlur={commit}
          sx={{
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: 'inherit',
            fontSize: '0.8rem',
            fontFamily: 'inherit',
            flex: 1,
            minWidth: 72,
            py: 0.25,
          }}
        />
      </Box>
      {helperText && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, ml: 0.25, fontSize: '0.68rem' }}>
          {helperText}
        </Typography>
      )}
    </Box>
  )
}
