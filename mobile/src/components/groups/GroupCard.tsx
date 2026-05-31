import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

const DAYS = ['일', '월', '화', '수', '목', '금', '토']
const formatDate = (iso: string) => {
  const d = new Date(iso)
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DAYS[d.getDay()]})`
}

interface GroupCardProps {
  group: {
    id: string
    title: string
    cover_image_url: string | null
    member_count: number
    max_members: number
    status: string
    scheduled_at: string | null
    location_name: string | null
    is_paid: boolean
    fee_amount?: number | null
    group_categories?: { name_ko: string; icon_name: string | null } | null
    regions?: { name_ko: string } | null
  }
}

export default function GroupCard({ group }: GroupCardProps) {
  const router = useRouter()
  const isFull = group.member_count >= group.max_members

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/groups/${group.id}`)}
      activeOpacity={0.88}
    >
      {/* 커버 이미지 */}
      <View style={styles.imageWrap}>
        {group.cover_image_url ? (
          <Image source={{ uri: group.cover_image_url }} style={styles.image} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="people" size={36} color="#D1D5DB" />
          </View>
        )}
        {/* 유료/무료 배지 */}
        <View style={[styles.priceBadge, group.is_paid ? styles.pricePaid : styles.priceFree]}>
          <Text style={[styles.priceText, group.is_paid ? styles.priceTextPaid : styles.priceTextFree]}>
            {group.is_paid
              ? (group.fee_amount ? `${group.fee_amount.toLocaleString()}원` : '유료')
              : '무료'}
          </Text>
        </View>
      </View>

      {/* 정보 */}
      <View style={styles.info}>
        {/* 카테고리 태그 */}
        {group.group_categories && (
          <View style={styles.tagRow}>
            <View style={styles.tag}>
              <Text style={styles.tagText}>{group.group_categories.name_ko}</Text>
            </View>
            {group.regions && (
              <View style={styles.tag}>
                <Text style={styles.tagText}>{group.regions.name_ko}</Text>
              </View>
            )}
          </View>
        )}

        {/* 제목 */}
        <Text style={styles.title} numberOfLines={2}>{group.title}</Text>

        {/* 날짜 */}
        {group.scheduled_at && (
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={13} color="#9CA3AF" />
            <Text style={styles.metaText}>{formatDate(group.scheduled_at)}</Text>
          </View>
        )}

        {/* 하단: 인원 */}
        <View style={styles.bottomRow}>
          <View style={styles.memberInfo}>
            <Ionicons name="person-outline" size={13} color="#9CA3AF" />
            <Text style={[styles.memberText, isFull && styles.fullText]}>
              {group.member_count} / {group.max_members}명
            </Text>
          </View>
          {isFull && (
            <View style={styles.fullBadge}>
              <Text style={styles.fullBadgeText}>마감</Text>
            </View>
          )}
          {/* 모집중 인디케이터 */}
          {!isFull && group.status === 'recruiting' && (
            <View style={styles.recruitingBadge}>
              <View style={styles.recruitingDot} />
              <Text style={styles.recruitingText}>모집중</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 12,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  imageWrap: {
    height: 170,
    backgroundColor: '#F3F4F6',
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pricePaid: { backgroundColor: '#FF6B35' },
  priceFree: { backgroundColor: '#22C55E' },
  priceText: { fontSize: 12, fontWeight: '700' },
  priceTextPaid: { color: '#fff' },
  priceTextFree: { color: '#fff' },
  info: {
    padding: 14,
    gap: 6,
  },
  tagRow: { flexDirection: 'row', gap: 6 },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
  },
  tagText: { fontSize: 11, color: '#6B7280', fontWeight: '500' },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    lineHeight: 22,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: { fontSize: 12, color: '#9CA3AF' },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  memberInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  memberText: { fontSize: 13, color: '#6B7280', fontWeight: '500' },
  fullText: { color: '#EF4444' },
  fullBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#FEF2F2',
    borderRadius: 6,
  },
  fullBadgeText: { fontSize: 11, color: '#EF4444', fontWeight: '700' },
  recruitingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  recruitingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22C55E',
  },
  recruitingText: { fontSize: 12, color: '#22C55E', fontWeight: '600' },
})
