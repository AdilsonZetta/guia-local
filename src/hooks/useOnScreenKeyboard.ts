import { useEffect, useState } from 'react'

function isTextField(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    target.matches(
      'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="file"]), textarea',
    )
  )
}

/** Hides the mobile pill while a text field is focused. Desktop is unchanged. */
export function useOnScreenKeyboard() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    let timer = 0

    const show = (event: FocusEvent) => {
      if (!mq.matches || !isTextField(event.target)) return
      window.clearTimeout(timer)
      setOpen(true)
    }

    const hide = (event: FocusEvent) => {
      if (!isTextField(event.target)) return
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (!isTextField(document.activeElement)) setOpen(false)
      }, 120)
    }

    const onBreakpoint = () => {
      if (!mq.matches) setOpen(false)
    }

    document.addEventListener('focusin', show)
    document.addEventListener('focusout', hide)
    mq.addEventListener('change', onBreakpoint)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('focusin', show)
      document.removeEventListener('focusout', hide)
      mq.removeEventListener('change', onBreakpoint)
    }
  }, [])

  useEffect(() => {
    if (open) document.body.dataset.keyboard = 'open'
    else delete document.body.dataset.keyboard
    return () => {
      delete document.body.dataset.keyboard
    }
  }, [open])

  return open
}
