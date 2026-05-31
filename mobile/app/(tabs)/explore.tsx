import { useEffect, useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, SafeAreaView, ActivityIndicator, RefreshControl, ScrollView,
} from 'react-native'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { supabase } from '../../src/lib/supabase'
import { useAuthStore } from '../../src/stores/authStore'
import GroupCard from '../../src/components/groups/GroupCard'

const CATEGORIES = [
  { id: 0,  name: '전체' },
  { id: 1,  name: '아웃도어' },
  { id: 2,  name: '피트니스' },
  { id: 3,  name: '뷰티' },
  { id: 4,  name: '공예/DIY' },
  { id: 5,  name: '스포츠' },
  { id: 6,  name: '베이킹' },
  { id: 7,  name: '문화예술' },
  { id: 8,  name: '온라인' },
  { id: 9,  name: '자기계발' },
  { id: 10, name: '모임' },
  { id: 11, name: '스토어' },
  { id: 12, name: '심리/상담' },
  { id: 13, name: '수상레포츠' },
  { id: 14, name: '음료' },
  { id: 15, name: '요리' },
  { id: 16, name: '국내여행' },
  { id: 17, name: '해외여행' },
]

const SUB_CATEGORIES: Record<number, string[]> = {
  1:  ['서핑', '등산·트레킹', '캠핑', '카약', '라이딩', '러닝'],
  2:  ['요가', '필라테스', '헬스', '수영', '클라이밍'],
  3:  ['메이크업', '네일', '헤어', '스킨케어'],
  4:  ['도자기', '가죽공예', '목공', '플라워', '그림'],
  5:  ['골프', '테니스', '배드민턴', '풋볼', '농구'],
  6:  ['브레드', '케이크', '쿠키', '마카롱'],
  7:  ['드로잉·회화', '사진', '음악', '공연·댄스'],
  8:  ['온라인 클래스', '온라인 모임'],
  9:  ['독서', '외국어', '재테크', '자격증'],
  10: ['친목모임', '맛집탐방', '독서모임', '여행모임'],
  11: ['팝업스토어', '마켓', '전시'],
  12: ['명상', '심리상담', '코칭'],
  13: ['스쿠버다이빙', '스노클링', '웨이크보드', '수상스키'],
  14: ['커피', '칵테일', '와인', '맥주'],
  15: ['한식', '태국음식', '양식', '일식'],
  16: ['방콕', '치앙마이', '파타야', '푸켓', '후아힌'],
  17: ['한국', '유럽', '일본', '동남아'],
}

const STATUS_TABS = [
  { key: 'all', label: '전체' },
  { key: 'recruiting', label: '모집중' },
  { key: 'ongoing', label: '진행중' },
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
  group_categories: { name_ko: string; icon_name: string | null } | null
  regions: { name_ko: string } | null
}

export default function ExploreScreen() {
  const router = useRouter()
  const { category } = useLocalSearchParams<{ category?: string }>()
  const { profile } = useAuthStore()
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(category ? parseInt(category) : 0)
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null)
  const [selectedStatus, setSelectedStatus] = useState('all')

  useEffect(() => {
    if (category) {
      setSelectedCategory(parseInt(category))
    } else {
      setSelectedCategory(0)
    }
    setSelectedSubCategory(null)
  }, [category])

  const subCategories = selectedCategory !== 0 ? (SUB_CATEGORIES[selectedCategory] ?? []) : []
  const selectedCategoryName = CATEGORIES.find(c => c.id === selectedCategory)?.name ?? '모임 찾기'

  const fetchGroups = useCallback(async () => {
    let query = supabase
      .from('groups')
      .select(`
        id, title, cover_image_url, member_count, max_members,
        status, scheduled_at, location_name, is_paid,
        group_categories(name_ko, icon_name),
        regions(name_ko)
      `)
      .eq('is_public', true)
      .eq('is_hidden', false)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (selectedStatus !== 'all') {
      query = query.eq('status', selectedStatus)
    }
    if (selectedCategory !== 0) {
      query = query.eq('category_id', selectedCategory)
    }
    if (selectedSubCategory) {
      query = query.ilike('title', `%${selectedSubCategory}%`)
    }
    if (search.trim()) {
      query = query.ilike('title', `%${search.trim()}%`)
    }

    const { data } = await query.limit(50)
    setGroups((data as Group[]) ?? [])
  }, [selectedCategory, selectedSubCategory, selectedStatus, search])

  useEffect(() => {
    setLoading(true)
    fetchGroups().finally(() => setLoading(false))
  }, [fetchGroups])

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    await fetchGroups()
    setRefreshing(false)
  }, [fetchGroups])

  const handleCategorySelect = (id: number) => {
    setSelectedCategory(id)
    setSelectedSubCategory(null)
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        {selectedCategory !== 0 ? (
          <TouchableOpacity style={styles.categoryHeader} onPress={() => handleCategorySelect(0)}>
            <Text style={styles.categoryHeaderText}>{selectedCategoryName}</Text>
            <Ionicons name="chevron-down" size={18} color="#1A1A1A" />
          </TouchableOpacity>
        ) : (
          <Text style={styles.title}>피드</Text>
        )}
      </View>

      {/* 검색바 */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color="#9CA3AF" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="모임 이름으로 검색"
          placeholderTextColor="#9CA3AF"
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>

      {/* 카테고리 필터 */}
      <FlatList
        data={CATEGORIES}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.categoryList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.categoryChip, selectedCategory === item.id && styles.categoryChipActive]}
            onPress={() => handleCategorySelect(item.id)}
          >
            <Text style={[styles.categoryText, selectedCategory === item.id && styles.categoryTextActive]}>
              {item.name}
            </Text>
          </TouchableOpacity>
        )}
        style={styles.categoryScroll}
      />

      {/* 서브카테고리 탭 */}
      {subCategories.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subCategoryList}
          style={styles.subCategoryScroll}
        >
          <TouchableOpacity
            style={[styles.subChip, selectedSubCategory === null && styles.subChipActive]}
            onPress={() => setSelectedSubCategory(null)}
          >
            <Text style={[styles.subChipText, selectedSubCategory === null && styles.subChipTextActive]}>전체</Text>
          </TouchableOpacity>
          {subCategories.map((sub) => (
            <TouchableOpacity
              key={sub}
              style={[styles.subChip, selectedSubCategory === sub && styles.subChipActive]}
              onPress={() => setSelectedSubCategory(sub)}
            >
              <Text style={[styles.subChipText, selectedSubCategory === sub && styles.subChipTextActive]}>
                {sub}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* 모임 목록 */}
      {loading ? (
        <ActivityIndicator color="#FF6B35" style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={groups}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <GroupCard group={item} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B35" />
          }
          ListHeaderComponent={
            selectedCategory !== 0 ? (
              <Text style={styles.resultCount}>
                {selectedCategoryName}{selectedSubCategory ? ` · ${selectedSubCategory}` : ''} {groups.length}개
              </Text>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name="people-outline" size={60} color="#E5E7EB" />
              <Text style={styles.emptyTitle}>모임이 없습니다</Text>
              <Text style={styles.emptyDesc}>다른 카테고리나 검색어로 찾아보세요</Text>
            </View>
          }
        />
      )}

      {/* 모임 만들기 FAB */}
      {profile?.is_host && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push('/groups/create')}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#fff',
  },
  title: { fontSize: 22, fontWeight: '700', color: '#1A1A1A' },
  categoryHeader: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  categoryHeaderText: { fontSize: 22, fontWeight: '800', color: '#1A1A1A' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    marginHorizontal: 16,
    marginVertical: 10,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 15, color: '#1A1A1A' },
  statusTabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 4,
  },
  statusTab: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  statusTabActive: { backgroundColor: '#1A1A1A' },
  statusTabText: { fontSize: 13, color: '#6B7280', fontWeight: '500' },
  statusTabTextActive: { color: '#fff', fontWeight: '600' },
  categoryScroll: { maxHeight: 48 },
  categoryList: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  categoryChipActive: { backgroundColor: '#FF6B35' },
  categoryText: { fontSize: 13, color: '#6B7280', fontWeight: '500' },
  categoryTextActive: { color: '#fff', fontWeight: '600' },
  subCategoryScroll: {
    maxHeight: 46,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  subCategoryList: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  subChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#fff',
  },
  subChipActive: { borderColor: '#FF6B35', backgroundColor: '#FFF3EE' },
  subChipText: { fontSize: 13, color: '#6B7280', fontWeight: '500' },
  subChipTextActive: { color: '#FF6B35', fontWeight: '600' },
  resultCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    paddingHorizontal: 4,
    paddingBottom: 12,
  },
  listContent: { padding: 16, paddingTop: 8 },
  emptyWrap: { alignItems: 'center', paddingTop: 60 },
  emptyTitle: {
    fontSize: 18, fontWeight: '600', color: '#374151',
    marginTop: 16, marginBottom: 8,
  },
  emptyDesc: { fontSize: 14, color: '#9CA3AF' },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
})
