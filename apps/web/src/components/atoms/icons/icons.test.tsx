import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ArrowRightIcon } from './ArrowRightIcon'
import { ChatIcon } from './ChatIcon'
import { CloseIcon } from './CloseIcon'
import { CodeIcon } from './CodeIcon'
import { DeleteIcon } from './DeleteIcon'
import { FeedIcon } from './FeedIcon'
import { InfoIcon } from './InfoIcon'
import { LogoutIcon } from './LogoutIcon'
import { ProfileIcon } from './ProfileIcon'
import { PublishIcon } from './PublishIcon'
import { SearchIcon } from './SearchIcon'
import { ShareIcon } from './ShareIcon'
import { UploadIcon } from './UploadIcon'
import { ClipboardIcon } from './ClipboardIcon'
import { LoginIcon } from './LoginIcon'

describe('icons', () => {
  it.each([
    ArrowRightIcon,
    ClipboardIcon,
    LoginIcon,
    ChatIcon,
    CloseIcon,
    CodeIcon,
    DeleteIcon,
    FeedIcon,
    InfoIcon,
    LogoutIcon,
    ProfileIcon,
    PublishIcon,
    SearchIcon,
    ShareIcon,
    UploadIcon,
  ])('%o is hidden from assistive technology', (Icon) => {
    const { container } = render(<Icon />)

    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })
})
