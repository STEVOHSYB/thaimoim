import { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, Image, KeyboardAvoidingView, Platform,
} from 'react-native'
import { Link } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import * as Linking from 'expo-linking'
import { useTranslation } from 'react-i18next'
import { supabase } from '../../src/lib/supabase'
import Button from '../../src/components/common/Button'
import Input from '../../src/components/common/Input'

WebBrowser.maybeCompleteAuthSession()

export default function LoginScreen() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})

  const validate = () => {
    const newErrors: { email?: string; password?: string } = {}
    if (!email) newErrors.email = t('auth.invalid_email')
    else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = t('auth.invalid_email')
    if (!password) newErrors.password = t('auth.password_min')
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleLogin = async () => {
    if (!validate()) return
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) Alert.alert(t('common.error'), t('auth.login_failed'))
  }

  const handleGoogleLogin = async () => {
    setGoogleLoading(true)
    const redirectTo = Linking.createURL('auth/callback')
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    })
    if (error) {
      setGoogleLoading(false)
      Alert.alert(t('common.error'), error.message)
      return
    }
    if (data?.url) {
      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo)
      if (result.type === 'success') {
        const url = result.url
        const params = new URL(url)
        const accessToken = params.searchParams.get('access_token')
        const refreshToken = params.searchParams.get('refresh_token')
        if (accessToken && refreshToken) {
          await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
        }
      }
    }
    setGoogleLoading(false)
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* 로고 */}
        <View style={styles.logoWrap}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>TM</Text>
          </View>
          <Text style={styles.appName}>{t('common.app_name')}</Text>
          <Text style={styles.tagline}>พบเพื่อนใหม่ที่ใช่</Text>
        </View>

        {/* 입력 폼 */}
        <View style={styles.form}>
          <Input
            label={t('auth.email')}
            placeholder="email@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            error={errors.email}
          />
          <Input
            label={t('auth.password')}
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            isPassword
            error={errors.password}
          />

          <TouchableOpacity style={styles.forgotWrap}>
            <Link href="/(auth)/reset-password">
              <Text style={styles.forgotText}>{t('auth.forgot_password')}</Text>
            </Link>
          </TouchableOpacity>

          <Button
            title={t('auth.login')}
            onPress={handleLogin}
            loading={loading}
            style={styles.loginBtn}
          />

          {/* 구분선 */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>หรือ</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Google 로그인 */}
          <Button
            title={t('auth.login_with_google')}
            onPress={handleGoogleLogin}
            loading={googleLoading}
            variant="outline"
          />
        </View>

        {/* 회원가입 링크 (하단 숨김 처리 — 필요시 복원) */}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingTop: 80,
    paddingBottom: 40,
  },
  logoWrap: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  tagline: {
    fontSize: 15,
    color: '#6B7280',
  },
  form: {
    flex: 1,
  },
  forgotWrap: {
    alignItems: 'flex-end',
    marginTop: -8,
    marginBottom: 24,
  },
  forgotText: {
    fontSize: 14,
    color: '#FF6B35',
    fontWeight: '500',
  },
  loginBtn: {
    marginBottom: 24,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 14,
    color: '#9CA3AF',
  },
  registerWrap: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
  },
  registerText: {
    fontSize: 15,
    color: '#6B7280',
  },
  registerLink: {
    fontSize: 15,
    color: '#FF6B35',
    fontWeight: '600',
  },
})
