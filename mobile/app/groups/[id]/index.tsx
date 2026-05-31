import { useEffect, useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, SafeAreaView, ActivityIndicator, Alert,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { supabase } from '../../../src/lib/supabase'
import { useAuthStore } from '../../../src/stores/authStore'

const DAYS = ['일', '월', '화', '수', '목', '금', '토']
const formatDate = (iso: string) => {
  const d = new Date(iso)
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DAYS[d.getDay()]}) ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

type GroupDetail = {
  id: string
  title: string
  description: string | null
  cover_image_url: string | null
  member_count: number
  max_members: number
  status: string
  scheduled_at: string | null
  location_name: string | null
  location_address: string | null
  is_paid: boolean
  fee_amount: number | null
  fee_description: string | null
  host_id: string
  is_approval_required: boolean
  group_categories: { name_ko: string; icon_name: string | null } | null
  regions: { name_ko: string } | null
  profiles: { nickname: string; is_host: boolean } | null
}

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { session, user } = useAuthStore()

  const [group, setGroup] = useState<GroupDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [memberStatus, setMemberStatus] = useState<string | null>(null)
  const [joining, setJoining] = useState(false)

  const fetchGroup = useCallback(async () => {
    const { data } = await supabase
      .from('groups')
      .select(`
        id, title, description, cover_image_url, member_count, max_members,
        status, scheduled_at, location_name, location_address,
        is_paid, fee_amount, fee_description, host_id, is_approval_required,
        group_categories(name_ko, icon_name),
        regions(name_ko),
        profiles!groups_host_id_fkey(nickname, is_host)
      `)
      .eq('id', id)
      .single()

    setGroup(data as GroupDetail)
  }, [id])

  const fetchMemberStatus = useCallback(async () => {
    if (!user) return
    const { data } = await supabase
      .from('group_members')
      .select('status')
      .eq('group_id', id)
      .eq('user_id', user.id)
      .single()
    setMemberStatus(data?.status ?? null)
  }, [id, user])

  useEffect(() => {
    setLoading(true)
    Promise.all([fetchGroup(), fetchMemberStatus()]).finally(() => setLoading(false))
  }, [fetchGroup, fetchMemberStatus])

  const handleJoin = async () => {
    if (!session) {
      Alert.alert('로그인 필요', '모임 참가는 로그인 후 이용할 수 있습니다.', [
        { text: '취소', style: 'cancel' },
        { text: '로그인', onPress: () => router.push('/(auth)/login') },
      ])
      return
    }
    if (!group) return

    setJoining(true)
    const status = group.is_approval_required ? 'pending' : 'approved'
    const { error } = await supabase.from('group_members').insert({
      group_id: group.id,
      user_id: user!.id,
      status,
      role: 'member',
    })
    setJoining(false)

    if (error) {
      Alert.alert('오류', '참가 신청 중 문제가 발생했습니다.')
      return
    }
    setMemberStatus(status)
    Alert.alert(
      status === 'pending' ? '신청 완료' : '참가 완료',
      status === 'pending' ? '호스트 승인 후 참가됩니다.' : '모임에 참가했습니다!'
    )
  }

  const handleLeave = () => {
    Alert.alert('모임 탈퇴', '정말 탈퇴하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '탈퇴',
        style: 'destructive',
        onPress: async () => {
          await supabase
            .from('group_members')
            .delete()
            .eq('group_id', id)
            .eq('user_id', user!.id)
          setMemberStatus(null)
        },
      },
    ])
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator color="#FF6B35" style={{ marginTop: 100 }} />
      </SafeAreaView>
    )
  }

  if (!group) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorWrap}>
          <Text style={styles.errorText}>모임을 찾을 수 없습니다.</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backLink}>돌아가기</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  const isFull = group.member_count >= group.max_members
  const isHost = user?.id === group.host_id
  const statusLabel = group.status === 'recruiting' ? '모집중' : group.status === 'ongoing' ? '진행중' : '종료'
  const statusColor = group.status === 'recruiting' ? '#22C55E' : '#9CA3AF'

  const renderJoinButton = () => {
    if (isHost) {
      return (
        <TouchableOpacity style={[styles.joinBtn, styles.hostBtn]} onPress={() => router.push(`/groups/${id}/manage` as any)}>
          <Text style={styles.joinBtnText}>모임 관리</Text>
        </TouchableOpacity>
      )
    }
    if (memberStatus === 'approved') {
      return (
        <TouchableOpacity style={[styles.joinBtn, styles.leaveBtn]} onPress={handleLeave}>
          <Text style={[styles.joinBtnText, { color: '#EF4444' }]}>탈퇴하기</Text>
        </TouchableOpacity>
      )
    }
    if (memberStatus === 'pending') {
      return (
        <View style={[styles.joinBtn, styles.pendingBtn]}>
          <Text style={[styles.joinBtnText, { color: '#6B7280' }]}>승인 대기중</Text>
        </View>
      )
    }
    if (group.status !== 'recruiting' || isFull) {
      return (
        <View style={[styles.joinBtn, styles.disabledBtn]}>
          <Text style={[styles.joinBtnText, { color: '#9CA3AF' }]}>{isFull ? '모집 마감' : '모집 종료'}</Text>
        </View>
      )
    }
    return (
      <TouchableOpacity style={styles.joinBtn} onPress={handleJoin} disabled={joining}>
        {joining ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Text style={styles.joinBtnText}>
            {group.is_approval_required ? '참가 신청하기' : '바로 참가하기'}
          </Text>
        )}
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{group.title}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* 커버 이미지 */}
        <View style={styles.imageWrap}>
          {group.cover_image_url ? (
            <Image source={{ uri: group.cover_image_url }} style={styles.image} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="people" size={60} color="#D1D5DB" />
            </View>
          )}
          <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
            <Text style={styles.statusBadgeText}>{statusLabel}</Text>
          </View>
        </View>

        <View style={styles.content}>
          {/* 카테고리 */}
          {group.group_categories && (
            <Text style={styles.category}>{group.group_categories.name_ko}</Text>
          )}

          {/* 제목 */}
          <Text style={styles.title}>{group.title}</Text>

          {/* 호스트 */}
          <View style={styles.hostRow}>
            <View style={styles.hostAvatar}>
              <Text style={styles.hostAvatarText}>
                {group.profiles?.nickname?.[0]?.toUpperCase() ?? '?'}
              </Text>
            </View>
            <View>
              <Text style={styles.hostLabel}>호스트</Text>
              <Text style={styles.hostName}>{group.profiles?.nickname ?? '알 수 없음'}</Text>
            </View>
          </View>

          {/* 구분선 */}
          <View style={styles.divider} />

          {/* 모임 정보 */}
          <View style={styles.infoGrid}>
            {group.scheduled_at && (
              <View style={styles.infoRow}>
                <Ionicons name="calendar-outline" size={18} color="#6B7280" />
                <Text style={styles.infoText}>{formatDate(group.scheduled_at)}</Text>
              </View>
            )}
            {group.regions && (
              <View style={styles.infoRow}>
                <Ionicons name="location-outline" size={18} color="#6B7280" />
                <Text style={styles.infoText}>{group.regions.name_ko}</Text>
              </View>
            )}
            {group.location_name && (
              <View style={styles.infoRow}>
                <Ionicons name="map-outline" size={18} color="#6B7280" />
                <Text style={styles.infoText}>{group.location_name}</Text>
              </View>
            )}
            <View style={styles.infoRow}>
              <Ionicons name="people-outline" size={18} color="#6B7280" />
              <Text style={[styles.infoText, isFull && { color: '#EF4444' }]}>
                {group.member_count} / {group.max_members}명
                {isFull && '  (마감)'}
              </Text>
            </View>
            {group.is_paid && (
              <View style={styles.infoRow}>
                <Ionicons name="card-outline" size={18} color="#6B7280" />
                <Text style={styles.infoText}>
                  유료{group.fee_amount ? ` · ${group.fee_amount.toLocaleString()}원` : ''}
                  {group.fee_description ? `\n${group.fee_description}` : ''}
                </Text>
              </View>
            )}
            {group.is_approval_required && (
              <View style={styles.infoRow}>
                <Ionicons name="shield-checkmark-outline" size={18} color="#6B7280" />
                <Text style={styles.infoText}>승인 후 참가</Text>
              </View>
            )}
          </View>

          {/* 구분선 */}
          <View style={styles.divider} />

          {/* 소개 */}
          {group.description ? (
            <View style={styles.descWrap}>
              <Text style={styles.descLabel}>모임 소개</Text>
              <Text style={styles.descText}>{group.description}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* 하단 참가 버튼 */}
      <View style={styles.bottomBar}>
        {renderJoinButton()}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '600', color: '#1A1A1A', textAlign: 'center' },
  imageWrap: {
    height: 220,
    backgroundColor: '#F3F4F6',
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  statusBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusBadgeText: { fontSize: 12, color: '#fff', fontWeight: '600' },
  content: { padding: 20 },
  category: { fontSize: 13, color: '#FF6B35', fontWeight: '600', marginBottom: 6 },
  title: { fontSize: 22, fontWeight: '700', color: '#1A1A1A', lineHeight: 30, marginBottom: 16 },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  hostAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hostAvatarText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  hostLabel: { fontSize: 11, color: '#9CA3AF' },
  hostName: { fontSize: 15, fontWeight: '600', color: '#1A1A1A' },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 20 },
  infoGrid: { gap: 14 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  infoText: { fontSize: 15, color: '#374151', flex: 1, lineHeight: 22 },
  descWrap: { gap: 10 },
  descLabel: { fontSize: 16, fontWeight: '700', color: '#1A1A1A' },
  descText: { fontSize: 15, color: '#4B5563', lineHeight: 24 },
  bottomBar: {
    padding: 16,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    backgroundColor: '#fff',
  },
  joinBtn: {
    backgroundColor: '#FF6B35',
    borderRadius: 14,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  hostBtn: { backgroundColor: '#1A1A1A' },
  leaveBtn: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' },
  pendingBtn: { backgroundColor: '#F3F4F6' },
  disabledBtn: { backgroundColor: '#F3F4F6' },
  errorWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { fontSize: 16, color: '#6B7280' },
  backLink: { fontSize: 15, color: '#FF6B35', fontWeight: '600' },
})
