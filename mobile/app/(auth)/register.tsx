import { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, KeyboardAvoidingView, Platform,
} from 'react-native'
import { Link, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { supabase } from '../../src/lib/supabase'
import Button from '../../src/components/common/Button'
import Input from '../../src/components/common/Input'

export default function RegisterScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const [nickname, setNickname] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validate = () => {
    const e: Record<string, string> = {}
    if (!nickname || nickname.length < 2) e.nickname = '닉네임은 2자 이상이어야 합니다'
    if (!email || !/\S+@\S+\.\S+/.test(email)) e.email = t('auth.invalid_email')
    if (!password || password.length < 8) e.password = t('auth.password_min')
    if (password !== confirmPassword) e.confirmPassword = t('auth.password_mismatch')
    if (!agreed) e.agreed = '약관에 동의해주세요'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleRegister = async () => {
    if (!validate()) return
    setLoading(true)

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { nickname },
      },
    })

    setLoading(false)

    if (error) {
      Alert.alert(t('common.error'), error.message)
      return
    }

    if (data.user && !data.session) {
      // 이메일 인증 필요
      Alert.alert(
        '이메일 인증',
        `${email} 으로 인증 메일을 보냈습니다. 확인 후 로그인해주세요.`,
        [{ text: '확인', onPress: () => router.replace('/(auth)/login') }]
      )
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* 헤더 */}
        <View style={styles.header}>
          <Text style={styles.title}>{t('auth.register')}</Text>
          <Text style={styles.subtitle}>ThaiMoim에 오신 것을 환영합니다</Text>
        </View>

        {/* 폼 */}
        <View style={styles.form}>
          <Input
            label={t('profile.nickname')}
            placeholder="홍길동"
            value={nickname}
            onChangeText={setNickname}
            error={errors.nickname}
          />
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
            placeholder="8자 이상"
            value={password}
            onChangeText={setPassword}
            isPassword
            error={errors.password}
          />
          <Input
            label={t('auth.confirm_password')}
            placeholder="비밀번호 재입력"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            isPassword
            error={errors.confirmPassword}
          />

          {/* 약관 동의 */}
          <TouchableOpacity style={styles.agreeRow} onPress={() => setAgreed(!agreed)}>
            <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
              {agreed && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.agreeText}>
              {t('auth.terms_of_service')} 및 {t('auth.privacy_policy')}에 동의합니다
            </Text>
          </TouchableOpacity>
          {errors.agreed && <Text style={styles.errorText}>{errors.agreed}</Text>}

          <Button
            title={t('auth.register')}
            onPress={handleRegister}
            loading={loading}
            style={styles.registerBtn}
          />
        </View>

        {/* 로그인 링크 */}
        <View style={styles.loginWrap}>
          <Text style={styles.loginText}>{t('auth.have_account')}</Text>
          <Link href="/(auth)/login">
            <Text style={styles.loginLink}>{t('auth.login')}</Text>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 36,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#6B7280',
  },
  form: {
    flex: 1,
  },
  agreeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    marginTop: 4,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  checkboxChecked: {
    backgroundColor: '#FF6B35',
    borderColor: '#FF6B35',
  },
  checkmark: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  agreeText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginBottom: 12,
  },
  registerBtn: {
    marginTop: 24,
  },
  loginWrap: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
  },
  loginText: {
    fontSize: 15,
    color: '#6B7280',
  },
  loginLink: {
    fontSize: 15,
    color: '#FF6B35',
    fontWeight: '600',
  },
})
