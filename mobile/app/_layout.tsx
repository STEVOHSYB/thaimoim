import { useEffect } from 'react'
import { Slot, useRouter, useSegments } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { supabase } from '../src/lib/supabase'
import { useAuthStore } from '../src/stores/authStore'
import '../src/lib/i18n'

function RootLayoutNav() {
  const { session, isLoading, setSession, setProfile, setLoading } = useAuthStore()
  const segments = useSegments()
  const router = useRouter()

  useEffect(() => {
    // 현재 세션 확인
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    // 세션 변경 감지
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session)

      if (session) {
        // 프로필 로드
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single()
        setProfile(profile)
      } else {
        setProfile(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (isLoading) return

    const inAuthGroup = segments[0] === '(auth)'

    // 로그인 후 auth 화면에 있으면 홈으로 이동
    if (session && inAuthGroup) {
      router.replace('/(tabs)')
    }
    // 비로그인 상태에서는 홈(탭)을 그대로 보여줌
    // 로그인이 필요한 기능은 각 화면에서 개별 처리
  }, [session, segments, isLoading])

  return (
    <>
      <StatusBar style="auto" />
      <Slot />
    </>
  )
}

export default RootLayoutNav
