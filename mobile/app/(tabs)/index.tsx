import { useEffect, useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl, SafeAreaView,
  ActivityIndicator, ImageBackground, Dimensions,
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { supabase } from '../../src/lib/supabase'
import { useAuthStore } from '../../src/stores/authStore'
import GroupCard from '../../src/components/groups/GroupCard'

const { width: SW } = Dimensions.get('window')

const CATEGORIES = [
  { id: 0,  name: '전체',    emoji: '🌐' },
  { id: 1,  name: '아웃도어', emoji: '🏕️' },
  { id: 2,  name: '피트니스', emoji: '💪' },
  { id: 3,  name: '뷰티',    emoji: '💄' },
  { id: 4,  name: '공예/DIY', emoji: '🔨' },
  { id: 5,  name: '스포츠',  emoji: '⚽' },
  { id: 6,  name: '베이킹',  emoji: '🥐' },
  { id: 7,  name: '문화예술', emoji: '🎨' },
  { id: 8,  name: '온라인',  emoji: '💻' },
  { id: 9,  name: '자기계발', emoji: '📈' },
  { id: 10, name: '모임',    emoji: '👥' },
  { id: 11, name: '스토어',  emoji: '🛍️' },
  { id: 12, name: '심리/상담', emoji: '🧠' },
  { id: 13, name: '수상레포츠', emoji: '🏄' },
  { id: 14, name: '음료',    emoji: '🍹' },
  { id: 15, name: '요리',    emoji: '🍳' },
  { id: 16, name: '국내여행', emoji: '🗺️' },
  { id: 17, name: '해외여행', emoji: '✈️' },
]

type Group = {
  id: string
  title: string
  cover_image_url: string | null
  member_count: number
  max_members: number
  status: string
  scheduled_at: string | null
  location_name: string | null
  is_paid: boolean
  fee_amount: number | null
  group_categories: { name_ko: string; icon_name: string | null } | null
  regions: { name_ko: string } | null
}

type Notice = {
  id: number
  title: string
  body: string | null
  image_url: string | null
  link_url: string | null
}

export default function HomeScreen() {
  const router = useRouter()
  const { profile } = useAuthStore()

  const [popularGroups, setPopularGroups] = useState<Group[]>([])
  const [newGroups, setNewGroups] = useState<Group[]>([])
  const [notices, setNotices] = useState<Notice[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchNotices = useCallback(async () => {
    const { data } = await supabase
      .from('notices')
      .select('id, title, body, image_url, link_url')
      .order('sort_order', { ascending: true })
    setNotices((data as Notice[]) ?? [])
  }, [])

  const fetchGroups = useCallback(async () => {
    const baseQuery = () => {
      let q = supabase
        .from('groups')
        .select(`
          id, title, cover_image_url, member_count, max_members,
          status, scheduled_at, location_name, is_paid, fee_amount,
          group_categories(name_ko, icon_name),
          regions(name_ko)
        `)
        .eq('is_public', true)
        .eq('is_hidden', false)
        .is('deleted_at', null)
        .eq('status', 'recruiting')
      return q
    }

    const [{ data: popular }, { data: newG }] = await Promise.all([
      baseQuery().order('member_count', { ascending: false }).limit(10),
      baseQuery().order('created_at', { ascending: false }).limit(10),
    ])
    setPopularGroups((popular as Group[]) ?? [])
    setNewGroups((newG as Group[]) ?? [])
  }, [])

  useEffect(() => {
    setLoading(true)
    Promise.all([fetchGroups(), fetchNotices()]).finally(() => setLoading(false))
  }, [fetchGroups, fetchNotices])

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    await Promise.all([fetchGroups(), fetchNotices()])
    setRefreshing(false)
  }, [fetchGroups, fetchNotices])

  const banner = notices[0] ?? null

  return (
    <SafeAreaView style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <Text style={styles.logo}>ThaiMoim</Text>
        <TouchableOpacity style={styles.headerBtn} onPress={() => router.push('/(tabs)/explore')}>
          <Ionicons name="search-outline" size={24} color="#1A1A1A" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B35" />}
      >
        {/* 히어로 배너 */}
        <TouchableOpacity activeOpacity={banner?.link_url ? 0.9 : 1} disabled={!banner?.link_url}>
          {banner?.image_url ? (
            <ImageBackground source={{ uri: banner.image_url }} style={styles.banner}>
              <View style={styles.bannerOverlay}>
                <Text style={styles.bannerTitle}>{banner.title}</Text>
                {banner.body && <Text style={styles.bannerBody}>{banner.body}</Text>}
                {notices.length > 1 && (
                  <Text style={styles.bannerCounter}>1/{notices.length} +</Text>
                )}
              </View>
            </ImageBackground>
          ) : (
            <View style={[styles.banner, styles.bannerFallback]}>
              <View style={styles.bannerOverlay}>
                <Text style={styles.bannerTitle}>{banner?.title ?? '태국에서 새로운 만남'}</Text>
                <Text style={styles.bannerBody}>{banner?.body ?? '지금 내 주변 모임을 찾아보세요'}</Text>
                {notices.length > 1 && (
                  <Text style={styles.bannerCounter}>1/{notices.length} +</Text>
                )}
              </View>
            </View>
          )}
        </TouchableOpacity>

        {/* 카테고리 */}
        <View style={styles.categorySection}>
          <View style={styles.categoryGrid}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={styles.categoryItem}
                onPress={() => {
                  if (cat.id === 0) {
                    router.push('/(tabs)/explore')
                  } else {
                    router.push({ pathname: '/(tabs)/explore', params: { category: String(cat.id) } })
                  }
                }}
                activeOpacity={0.7}
              >
                <View style={styles.categoryIconBox}>
                  <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
                </View>
                <Text style={styles.categoryLabel}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 모임 목록 */}
        {loading ? (
          <ActivityIndicator color="#FF6B35" style={{ marginTop: 40, marginBottom: 40 }} />
        ) : (
          <View>
            {/* 주간 인기 BEST */}
            {popularGroups.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>주간 인기 BEST 🏆</Text>
                  <TouchableOpacity onPress={() => router.push('/(tabs)/explore')}>
                    <Text style={styles.seeMore}>전체보기</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.hList}
                >
                  {popularGroups.map((g) => (
                    <GroupCardH key={g.id} group={g} />
                  ))}
                </ScrollView>
              </View>
            )}

            {/* 신규 모임 */}
            {newGroups.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>신규 모임 ✨</Text>
                  <TouchableOpacity onPress={() => router.push('/(tabs)/explore')}>
                    <Text style={styles.seeMore}>전체보기</Text>
                  </TouchableOpacity>
                </View>
                {newGroups.map((g) => (
                  <GroupCard key={g.id} group={g} />
                ))}
              </View>
            )}

          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

// ── 가로 스크롤 카드 ──────────────────────────────
const DAYS = ['일', '월', '화', '수', '목', '금', '토']
const CARD_W = SW * 0.44

function GroupCardH({ group }: { group: Group }) {
  const router = useRouter()
  const isFull = group.member_count >= group.max_members
  const formatDate = (iso: string) => {
    const d = new Date(iso)
    return `${d.getMonth() + 1}.${d.getDate()}(${DAYS[d.getDay()]})`
  }

  return (
    <TouchableOpacity
      style={cardH.card}
      onPress={() => router.push(`/groups/${group.id}`)}
      activeOpacity={0.88}
    >
      {/* 이미지 */}
      {group.cover_image_url ? (
        <ImageBackground
          source={{ uri: group.cover_image_url }}
          style={cardH.image}
          imageStyle={{ borderRadius: 12 }}
        >
          <View style={cardH.imageDim} />
          {group.is_paid && group.fee_amount ? (
            <View style={cardH.priceBadge}>
              <Text style={cardH.priceText}>{group.fee_amount.toLocaleString()}원</Text>
            </View>
          ) : (
            <View style={[cardH.priceBadge, cardH.freeBadge]}>
              <Text style={cardH.priceText}>무료</Text>
            </View>
          )}
        </ImageBackground>
      ) : (
        <View style={[cardH.image, cardH.imageFallback]}>
          <Text style={{ fontSize: 32 }}>🤝</Text>
          {group.is_paid && group.fee_amount ? (
            <View style={cardH.priceBadge}>
              <Text style={cardH.priceText}>{group.fee_amount.toLocaleString()}원</Text>
            </View>
          ) : (
            <View style={[cardH.priceBadge, cardH.freeBadge]}>
              <Text style={cardH.priceText}>무료</Text>
            </View>
          )}
        </View>
      )}

      {/* 텍스트 */}
      <View style={cardH.info}>
        {group.group_categories && (
          <Text style={cardH.category}>{group.group_categories.name_ko}</Text>
        )}
        <Text style={cardH.title} numberOfLines={2}>{group.title}</Text>
        <View style={cardH.metaRow}>
          {group.scheduled_at && (
            <Text style={cardH.meta}>{formatDate(group.scheduled_at)}</Text>
          )}
          {group.regions && (
            <Text style={cardH.meta}> · {group.regions.name_ko}</Text>
          )}
        </View>
        <Text style={[cardH.members, isFull && { color: '#EF4444' }]}>
          {group.member_count}/{group.max_members}명
          {isFull ? '  마감' : ''}
        </Text>
      </View>
    </TouchableOpacity>
  )
}

const cardH = StyleSheet.create({
  card: {
    width: CARD_W,
    marginRight: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  image: {
    width: '100%',
    height: CARD_W * 0.85,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  imageFallback: { alignItems: 'center', justifyContent: 'center' },
  imageDim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.06)', borderRadius: 12 },
  priceBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: '#FF6B35',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  freeBadge: { backgroundColor: '#22C55E' },
  priceText: { fontSize: 11, color: '#fff', fontWeight: '700' },
  info: { padding: 10, gap: 3 },
  category: { fontSize: 11, color: '#FF6B35', fontWeight: '600' },
  title: { fontSize: 13, fontWeight: '700', color: '#1A1A1A', lineHeight: 18 },
  metaRow: { flexDirection: 'row' },
  meta: { fontSize: 11, color: '#9CA3AF' },
  members: { fontSize: 11, color: '#6B7280', fontWeight: '500', marginTop: 2 },
})

// ── 스타일 ────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },

  // 헤더
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  logo: { fontSize: 22, fontWeight: '900', color: '#1A1A1A', letterSpacing: -0.5 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerBtn: { padding: 6 },
  avatar: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '700', color: '#fff' },

  // 배너
  banner: { width: '100%', height: 240, justifyContent: 'flex-end' },
  bannerFallback: { backgroundColor: '#1A1A1A' },
  bannerOverlay: {
    padding: 20,
    paddingBottom: 24,
    backgroundColor: 'rgba(0,0,0,0.35)',
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
  },
  bannerTitle: { fontSize: 24, fontWeight: '800', color: '#fff', lineHeight: 32, marginBottom: 4 },
  bannerBody: { fontSize: 14, color: 'rgba(255,255,255,0.85)' },
  bannerCounter: {
    position: 'absolute',
    right: 16, bottom: 16,
    fontSize: 13, color: 'rgba(255,255,255,0.8)', fontWeight: '600',
  },

  // 카테고리
  categorySection: {
    backgroundColor: '#fff',
    paddingHorizontal: 4,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  categoryItem: {
    width: '20%',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
  },
  categoryIconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryIconBoxActive: {},
  categoryEmoji: { fontSize: 34 },
  categoryLabel: { fontSize: 11, color: '#333', textAlign: 'center', lineHeight: 14 },
  categoryLabelActive: { color: '#FF6B35', fontWeight: '700' },
  categoryUnderline: { width: 20, height: 2, backgroundColor: '#FF6B35', borderRadius: 1 },

  // 섹션
  section: {
    backgroundColor: '#fff',
    paddingTop: 24,
    paddingBottom: 12,
    borderBottomWidth: 8,
    borderBottomColor: '#F5F5F5',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1A1A1A' },
  seeMore: { fontSize: 14, color: '#888', fontWeight: '500' },
  hList: { paddingHorizontal: 16, paddingBottom: 4 },
  emptyWrap: { alignItems: 'center', paddingTop: 60, paddingBottom: 40 },
  emptyEmoji: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#374151', marginBottom: 8 },
  emptyDesc: { fontSize: 14, color: '#9CA3AF' },
})
