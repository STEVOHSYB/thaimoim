import { useState } from 'react'
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { supabase } from '../../src/lib/supabase'
import Button from '../../src/components/common/Button'
import Input from '../../src/components/common/Input'
import { Ionicons } from '@expo/vector-icons'

export default function ResetPasswordScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleReset = async () => {
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      Alert.alert(t('common.error'), t('auth.invalid_email'))
      return
    }
    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email)
    setLoading(false)
    if (error) {
      Alert.alert(t('common.error'), error.message)
      return
    }
    setSent(true)
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
      </TouchableOpacity>

      {!sent ? (
        <>
          <View style={styles.header}>
            <Text style={styles.title}>{t('auth.reset_password')}</Text>
            <Text style={styles.subtitle}>
              가입하신 이메일로 비밀번호 재설정 링크를 보내드립니다
            </Text>
          </View>

          <Input
            label={t('auth.email')}
            placeholder="email@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />

          <Button
            title="재설정 링크 보내기"
            onPress={handleReset}
            loading={loading}
          />
        </>
      ) : (
        <View style={styles.successWrap}>
          <View style={styles.successIcon}>
            <Ionicons name="mail-outline" size={48} color="#FF6B35" />
          </View>
          <Text style={styles.successTitle}>이메일을 확인해주세요</Text>
          <Text style={styles.successDesc}>
            {email} 으로 비밀번호 재설정 링크를 보냈습니다
          </Text>
          <Button
            title={t('auth.login')}
            onPress={() => router.replace('/(auth)/login')}
            style={styles.backToLogin}
          />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  backBtn: {
    marginBottom: 32,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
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
    lineHeight: 22,
  },
  successWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
  },
  successIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FFF3EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  successDesc: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 40,
  },
  backToLogin: {
    width: '100%',
  },
})
