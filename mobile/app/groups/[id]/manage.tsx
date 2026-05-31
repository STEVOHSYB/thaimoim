import { useEffect, useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  SafeAreaView, Alert, ActivityIndicator,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { supabase } from '../../../src/lib/supabase'
import { useAuthStore } from '../../../src/stores/authStore'

type Member = {
  id: string
  user_id: string
  status: string
  role: string
  created_at: string
  profiles: { nickname: string } | null
}

type GroupInfo = {
  title: string
  host_id: string
  status: string
  member_count: number
  max_members: number
}

const TAB_PENDING = 'pending'
const TAB_APPROVED = 'approved'

export default function ManageGroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { user } = useAuthStore()

  const [group, setGroup] = useState<GroupInfo | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [activeTab, setActiveTab] = useState(TAB_PENDING)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const fetchGroup = useCallback(async () => {
    const { data } = await supabase
      .from('groups')
      .select('title, host_id, status, member_count, max_members')
      .eq('id', id)
      .single()
    setGroup(data as GroupInfo)
  }, [id])

  const fetchMembers = useCallback(async () => {
    const { data } = await supabase
      .from('group_members')
      .select('id, user_id, status, role, created_at, profiles(nickname)')
      .eq('group_id', id)
      .eq('status', activeTab)
      .order('created_at', { ascending: true })
    setMembers((data as Member[]) ?? [])
  }, [id, activeTab])

  useEffect(() => {
    setLoading(true)
    Promise.all([fetchGroup(), fetchMembers()]).finally(() => setLoading(false))
  }, [fetchGroup, fetchMembers])

  // 호스트 아닌 경우 접근 차단
  useEffect(() => {
    if (group && user && group.host_id !== user.id) {
      Alert.alert('접근 불가', '호스트만 접근할 수 있습니다.')
      router.back()
    }
  }, [group, user])

  const handleApprove = async (memberId: string, nickname: string) => {
    setActionLoading(memberId)
    const { error } = await supabase
      .from('group_members')
      .update({ status: 'approved' })
      .eq('id', memberId)
    setActionLoading(null)
    if (error) { Alert.alert('오류', '승인 중 문제가 발생했습니다.'); return }
    setMembers((prev) => prev.filter((m) => m.id !== memberId))
    Alert.alert('승인 완료', `${nickname}님을 승인했습니다.`)
  }

  const handleReject = (memberId: string, nickname: string) => {
    Alert.alert('거절', `${nickname}님의 신청을 거절하시겠습니까?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '거절',
        style: 'destructive',
        onPress: async () => {
          setActionLoading(memberId)
          await supabase.from('group_members').delete().eq('id', memberId)
          setActionLoading(null)
          setMembers((prev) => prev.filter((m) => m.id !== memberId))
        },
      },
    ])
  }

  const handleKick = (memberId: string, nickname: string) => {
    Alert.alert('내보내기', `${nickname}님을 모임에서 내보내시겠습니까?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '내보내기',
        style: 'destructive',
        onPress: async () => {
          setActionLoading(memberId)
          await supabase.from('group_members').delete().eq('id', memberId)
          setActionLoading(null)
          setMembers((prev) => prev.filter((m) => m.id !== memberId))
        },
      },
    ])
  }

  const handleCloseGroup = () => {
    Alert.alert('모임 마감', '모집을 마감하시겠습니까? 더 이상 참가 신청을 받지 않습니다.', [
      { text: '취소', style: 'cancel' },
      {
        text: '마감',
        style: 'destructive',
        onPress: async () => {
          await supabase.from('groups').update({ status: 'ongoing' }).eq('id', id)
          setGroup((prev) => prev ? { ...prev, status: 'ongoing' } : prev)
        },
      },
    ])
  }

  const handleReopenGroup = async () => {
    await supabase.from('groups').update({ status: 'recruiting' }).eq('id', id)
    setGroup((prev) => prev ? { ...prev, status: 'recruiting' } : prev)
  }

  const formatDate = (iso: string) => {
    const d = new Date(iso)
    return `${d.getMonth() + 1}.${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  }

  const renderMember = ({ item }: { item: Member }) => {
    const nickname = item.profiles?.nickname ?? '알 수 없음'
    const isLoading = actionLoading === item.id

    return (
      <View style={styles.memberCard}>
        <View style={styles.memberAvatar}>
          <Text style={styles.memberAvatarText}>{nickname[0]?.toUpperCase() ?? '?'}</Text>
        </View>
        <View style={styles.memberInfo}>
          <Text style={styles.memberName}>{nickname}</Text>
          <Text style={styles.memberDate}>신청일 {formatDate(item.created_at)}</Text>
        </View>
        {isLoading ? (
          <ActivityIndicator color="#FF6B35" />
        ) : activeTab === TAB_PENDING ? (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.approveBtn}
              onPress={() => handleApprove(item.id, nickname)}
            >
              <Text style={styles.approveBtnText}>승인</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.rejectBtn}
              onPress={() => handleReject(item.id, nickname)}
            >
              <Text style={styles.rejectBtnText}>거절</Text>
            </TouchableOpacity>
          </View>
        ) : (
          item.role !== 'host' && (
            <TouchableOpacity
              style={styles.kickBtn}
              onPress={() => handleKick(item.id, nickname)}
            >
              <Ionicons name="person-remove-outline" size={18} color="#EF4444" />
            </TouchableOpacity>
          )
        )}
      </View>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>모임 관리</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* 모임 요약 */}
      {group && (
        <View style={styles.groupSummary}>
          <Text style={styles.groupTitle} numberOfLines={1}>{group.title}</Text>
          <View style={styles.summaryRow}>
            <View style={[styles.statusChip, { backgroundColor: group.status === 'recruiting' ? '#DCFCE7' : '#F3F4F6' }]}>
              <Text style={[styles.statusChipText, { color: group.status === 'recruiting' ? '#16A34A' : '#6B7280' }]}>
                {group.status === 'recruiting' ? '모집중' : '진행중'}
              </Text>
            </View>
            <Text style={styles.memberCount}>{group.member_count} / {group.max_members}명</Text>
            {group.status === 'recruiting' ? (
              <TouchableOpacity style={styles.closeBtn} onPress={handleCloseGroup}>
                <Text style={styles.closeBtnText}>모집 마감</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.reopenBtn} onPress={handleReopenGroup}>
                <Text style={styles.reopenBtnText}>모집 재개</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* 탭 */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === TAB_PENDING && styles.tabActive]}
          onPress={() => setActiveTab(TAB_PENDING)}
        >
          <Text style={[styles.tabText, activeTab === TAB_PENDING && styles.tabTextActive]}>
            신청 대기
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === TAB_APPROVED && styles.tabActive]}
          onPress={() => setActiveTab(TAB_APPROVED)}
        >
          <Text style={[styles.tabText, activeTab === TAB_APPROVED && styles.tabTextActive]}>
            참가 멤버
          </Text>
        </TouchableOpacity>
      </View>

      {/* 멤버 목록 */}
      {loading ? (
        <ActivityIndicator color="#FF6B35" style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={members}
          keyExtractor={(item) => item.id}
          renderItem={renderMember}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons
                name={activeTab === TAB_PENDING ? 'mail-outline' : 'people-outline'}
                size={56}
                color="#E5E7EB"
              />
              <Text style={styles.emptyText}>
                {activeTab === TAB_PENDING ? '대기 중인 신청이 없습니다' : '참가 멤버가 없습니다'}
              </Text>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '600', color: '#1A1A1A', textAlign: 'center' },
  groupSummary: {
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 8,
  },
  groupTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A1A' },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  statusChipText: { fontSize: 12, fontWeight: '600' },
  memberCount: { fontSize: 13, color: '#6B7280', flex: 1 },
  closeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  closeBtnText: { fontSize: 12, color: '#EF4444', fontWeight: '600' },
  reopenBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  reopenBtnText: { fontSize: 12, color: '#16A34A', fontWeight: '600' },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: '#FF6B35' },
  tabText: { fontSize: 14, color: '#9CA3AF', fontWeight: '500' },
  tabTextActive: { color: '#FF6B35', fontWeight: '700' },
  listContent: { padding: 16, gap: 10 },
  memberCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  memberAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: { fontSize: 18, fontWeight: '700', color: '#fff' },
  memberInfo: { flex: 1 },
  memberName: { fontSize: 15, fontWeight: '600', color: '#1A1A1A' },
  memberDate: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 8 },
  approveBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#FF6B35',
  },
  approveBtnText: { fontSize: 13, color: '#fff', fontWeight: '600' },
  rejectBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  rejectBtnText: { fontSize: 13, color: '#6B7280', fontWeight: '600' },
  kickBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 15, color: '#9CA3AF' },
})
