import { useEffect, useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  SafeAreaView, ActivityIndicator, RefreshControl,
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { supabase } from '../../src/lib/supabase'
import { useAuthStore } from '../../src/stores/authStore'

type Notification = {
  id: string
  type: string
  title: string
  body: string | null
  is_read: boolean
  created_at: string
  target_type: string | null
  target_id: string | null
}

const TYPE_ICONS: Record<string, { name: string; color: string }> = {
  join_request: { name: 'person-add-outline', color: '#FF6B35' },
  join_approved: { name: 'checkmark-circle-outline', color: '#22C55E' },
  join_rejected: { name: 'close-circle-outline', color: '#EF4444' },
  new_post: { name: 'document-text-outline', color: '#3B82F6' },
  new_comment: { name: 'chatbubble-outline', color: '#8B5CF6' },
  new_message: { name: 'mail-outline', color: '#F59E0B' },
  system: { name: 'information-circle-outline', color: '#6B7280' },
}

const formatRelative = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return '방금'
  if (min < 60) return `${min}분 전`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}시간 전`
  const day = Math.floor(hr / 24)
  return `${day}일 전`
}

export default function NotificationsScreen() {
  const router = useRouter()
  const { session, user } = useAuthStore()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchNotifications = useCallback(async () => {
    if (!user) return
    const { data } = await supabase
      .from('notifications')
      .select('id, type, title, body, is_read, created_at, target_type, target_id')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)
    setNotifications((data as Notification[]) ?? [])
  }, [user])

  useEffect(() => {
    setLoading(true)
    fetchNotifications().finally(() => setLoading(false))
  }, [fetchNotifications])

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    await fetchNotifications()
    setRefreshing(false)
  }, [fetchNotifications])

  const handlePress = async (item: Notification) => {
    if (!item.is_read) {
      await supabase.from('notifications').update({ is_read: true }).eq('id', item.id)
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
      )
    }
    if (item.target_type === 'group' && item.target_id) {
      if (item.type === 'join_request') {
        router.push(`/groups/${item.target_id}/manage` as any)
      } else {
        router.push(`/groups/${item.target_id}` as any)
      }
    }
  }

  const handleReadAll = async () => {
    if (!user) return
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false)
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length

  if (!session) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>알림</Text>
        </View>
        <View style={styles.loginWrap}>
          <Ionicons name="notifications-outline" size={60} color="#E5E7EB" />
          <Text style={styles.loginText}>로그인 후 알림을 확인할 수 있습니다</Text>
          <TouchableOpacity style={styles.loginBtn} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.loginBtnText}>로그인</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>알림</Text>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={handleReadAll}>
            <Text style={styles.readAllText}>모두 읽음</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color="#FF6B35" style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B35" />
          }
          renderItem={({ item }) => {
            const icon = TYPE_ICONS[item.type] ?? TYPE_ICONS.system
            return (
              <TouchableOpacity
                style={[styles.item, !item.is_read && styles.itemUnread]}
                onPress={() => handlePress(item)}
                activeOpacity={0.7}
              >
                <View style={[styles.iconWrap, { backgroundColor: icon.color + '18' }]}>
                  <Ionicons name={icon.name as any} size={22} color={icon.color} />
                </View>
                <View style={styles.itemContent}>
                  <Text style={[styles.itemTitle, !item.is_read && styles.itemTitleUnread]}>
                    {item.title}
                  </Text>
                  {item.body && (
                    <Text style={styles.itemBody} numberOfLines={2}>{item.body}</Text>
                  )}
                  <Text style={styles.itemTime}>{formatRelative(item.created_at)}</Text>
                </View>
                {!item.is_read && <View style={styles.unreadDot} />}
              </TouchableOpacity>
            )
          }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name="notifications-outline" size={60} color="#E5E7EB" />
              <Text style={styles.emptyText}>알림이 없습니다</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  title: { fontSize: 22, fontWeight: '700', color: '#1A1A1A' },
  readAllText: { fontSize: 14, color: '#FF6B35', fontWeight: '500' },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F9FAFB',
  },
  itemUnread: { backgroundColor: '#FFFBF9' },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  itemContent: { flex: 1, gap: 3 },
  itemTitle: { fontSize: 14, fontWeight: '500', color: '#374151', lineHeight: 20 },
  itemTitleUnread: { fontWeight: '700', color: '#1A1A1A' },
  itemBody: { fontSize: 13, color: '#6B7280', lineHeight: 18 },
  itemTime: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF6B35',
    marginTop: 6,
    flexShrink: 0,
  },
  loginWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  loginText: { fontSize: 15, color: '#9CA3AF', textAlign: 'center' },
  loginBtn: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 40,
    paddingVertical: 12,
    borderRadius: 12,
  },
  loginBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  emptyWrap: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 15, color: '#9CA3AF' },
})
