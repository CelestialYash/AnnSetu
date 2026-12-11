// Android app glue (Capacitor). Everything here is a no-op in a normal browser.
import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { StatusBar, Style } from '@capacitor/status-bar'
import { LocalNotifications } from '@capacitor/local-notifications'
import { useData, useSessionUser } from './store.js'

export const isNative = Capacitor.isNativePlatform()

// Notification ids must be 32-bit integers.
const intId = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) & 0x7fffffff

export function NativeBridge() {
  const nav = useNavigate()
  const { pathname } = useLocation()
  const user = useSessionUser()
  const data = useData()
  const active = useRef(true)
  const seen = useRef(null)

  // The app has no marketing page: open on sign-in, or the dashboard when already signed in.
  useEffect(() => {
    if (isNative && pathname === '/') nav(user ? '/app' : '/login', { replace: true })
  }, [pathname, user, nav])

  useEffect(() => {
    if (!isNative) return
    StatusBar.setStyle({ style: Style.Light }).catch(() => {})
    StatusBar.setBackgroundColor({ color: '#F5F7F4' }).catch(() => {})
    const subs = [
      // Hardware back: close an open dialog first, then go back, then leave the app.
      App.addListener('backButton', ({ canGoBack }) => {
        if (document.querySelector('.modal')) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
        else if (canGoBack && !['/app', '/login'].includes(window.location.pathname)) window.history.back()
        else App.exitApp()
      }),
      App.addListener('appStateChange', ({ isActive }) => { active.current = isActive }),
      // Tapping a phone notification opens the matching screen.
      LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
        const link = notification.extra?.link
        if (link) nav(link)
      }),
    ]
    return () => subs.forEach((p) => p.then((h) => h.remove()))
  }, [nav])

  // Ask for notification permission once someone signs in.
  useEffect(() => {
    if (isNative && user) LocalNotifications.requestPermissions().catch(() => {})
    seen.current = null
  }, [user?.id])

  // New alerts become phone notifications while the app is in the background.
  // (In the foreground the in-app toast already shows them.)
  useEffect(() => {
    if (!isNative || !user) return
    const mine = data.notifications.filter((n) => n.userId === user.id && !n.read)
    if (!seen.current) { seen.current = new Set(mine.map((n) => n.id)); return }
    const fresh = mine.filter((n) => !seen.current.has(n.id))
    fresh.forEach((n) => seen.current.add(n.id))
    if (!fresh.length || active.current) return
    LocalNotifications.schedule({
      notifications: fresh.map((n) => ({ id: intId(n.id), title: 'AnnSetu', body: n.text, extra: { link: n.link || '/app' } })),
    }).catch(() => {})
  }, [data.notifications, user])

  return null
}
