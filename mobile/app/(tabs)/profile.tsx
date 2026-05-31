import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { supabase } from '../../src/lib/supabase'
import { useAuthStore } from '../../src/stores/authStore'
import { Ionicons } from '@expo/vector-icons'

export default function ProfileScreen() {
  const { t } = useTranslation()
  const { profile, session } = useAuthStore()
  const router = useRouter()

  // 비로그인 상태
  if (!session) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('profile.title')}</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Ionicons name="person-circle-outline" size={80} color="#E5E7EB" />
          <Text style={{ fontSize: 20, fontWeight: '700', color: '#1A1A1A', marginTop: 16, marginBottom: 8 }}>
            로그인이 필요합니다
          </Text>
          <Text style={{ fontSize: 14, color: '#9CA3AF', textAlign: 'center', marginBottom: 32, lineHeight: 20 }}>
            로그인하면 모임 참가, 채팅, 쪽지 등{'\n'}모든 기능을 사용할 수 있습니다
          </Text>
          <TouchableOpacity
            style={{ backgroundColor: '#FF6B35', paddingHorizontal: 40, paddingVertical: 14, borderRadius: 12, width: '100%', alignItems: 'center' }}
            onPress={() => router.push('/(auth)/login')}
          >
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>{t('auth.login')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ marginTop: 12, paddingVertical: 14, width: '100%', alignItems: 'center' }}
            onPress={() => router.push('/(auth)/register')}
          >
            <Text style={{ color: '#FF6B35', fontSize: 15, fontWeight: '600' }}>{t('auth.register')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  const handleLogout = () => {
    Alert.alert(t('auth.logout'), t('auth.logout_confirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('auth.logout'), style: 'destructive', onPress: () => supabase.auth.signOut() },
    ])
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('profile.title')}</Text>
      </View>

      {/* 프로필 정보 */}
      <View style={styles.profileWrap}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {profile?.nickname?.[0]?.toUpperCase() ?? '?'}
          </Text>
        </View>
        <Text style={styles.nickname}>{profile?.nickname ?? '...'}</Text>
        {profile?.is_host && (
          <View style={styles.hostBadge}>
            <Text style={styles.hostBadgeText}>{t('profile.host_badge')}</Text>
          </View>
        )}
      </View>

      {/* 메뉴 */}
      <View style={styles.menu}>
        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="person-outline" size={20} color="#374151" />
          <Text style={styles.menuText}>{t('profile.edit_profile')}</Text>
          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="people-outline" size={20} color="#374151" />
          <Text style={styles.menuText}>{t('profile.my_groups')}</Text>
          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="heart-outline" size={20} color="#374151" />
          <Text style={styles.menuText}>찜한 모임</Text>
          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="settings-outline" size={20} color="#374151" />
          <Text style={styles.menuText}>{t('settings.title')}</Text>
          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color="#EF4444" />
        <Text style={styles.logoutText}>{t('auth.logout')}</Text>
      </TouchableOpacity>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  title: { fontSize: 22, fontWeight: '700', color: '#1A1A1A' },
  profileWrap: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: { fontSize: 32, fontWeight: '700', color: '#fff' },
  nickname: { fontSize: 20, fontWeight: '700', color: '#1A1A1A', marginBottom: 8 },
  hostBadge: {
    backgroundColor: '#FFF3EE',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FF6B35',
  },
  hostBadgeText: { fontSize: 12, color: '#FF6B35', fontWeight: '600' },
  menu: {
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F9FAFB',
    gap: 12,
  },
  menuText: { flex: 1, fontSize: 16, color: '#374151' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 20,
    padding: 16,
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    justifyContent: 'center',
  },
  logoutText: { fontSize: 16, color: '#EF4444', fontWeight: '600' },
})
