import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import AddIcon from '@mui/icons-material/Add'
import FolderOpenIcon from '@mui/icons-material/FolderOpen'
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined'

interface Props {
  onNew: () => void
  onSettings: () => void
  siteRoot?: string
}

export function EmptyState({ onNew, onSettings, siteRoot }: Props) {
  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        px: 4,
        textAlign: 'center',
      }}
    >
      <Box
        sx={{
          width: 96,
          height: 96,
          borderRadius: '28px',
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'var(--md-sys-color-primary-container)',
          color: 'var(--md-sys-color-on-primary-container)',
          mb: 1,
        }}
      >
        <AutoStoriesOutlinedIcon sx={{ fontSize: 44 }} />
      </Box>
      <Typography variant="h5">选择一篇文章开始编辑</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
        从左侧列表挑选文章，或新建一篇。编辑时可直接粘贴截图，图片会自动保存到文章目录并生成 Markdown 链接。
      </Typography>
      {siteRoot && (
        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'var(--md-sys-typescale-mono-font)' }}>
          {siteRoot}
        </Typography>
      )}
      <Box sx={{ display: 'flex', gap: 1.5, mt: 1 }}>
        <Button variant="contained" startIcon={<AddIcon />} onClick={onNew}>
          新建文章
        </Button>
        <Button variant="outlined" startIcon={<FolderOpenIcon />} onClick={onSettings}>
          更换站点目录
        </Button>
      </Box>
    </Box>
  )
}
