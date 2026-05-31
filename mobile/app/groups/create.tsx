import { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, SafeAreaView, Alert, Switch, ActivityIndicator,
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { supabase } from '../../src/lib/supabase'
import { useAuthStore } from '../../src/stores/authStore'

const CATEGORIES = [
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

const REGIONS = [
  { id: 1, name: '방콕' },
  { id: 2, name: '치앙마이' },
  { id: 3, name: '파타야' },
  { id: 4, name: '푸켓' },
  { id: 5, name: '후아힌' },
  { id: 6, name: '코사무이' },
  { id: 7, name: '끄라비' },
  { id: 8, name: '핫야이' },
  { id: 9, name: '기타' },
]

export default function CreateGroupScreen() {
  const router = useRouter()
  const { user, profile } = useAuthStore()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [subCategory, setSubCategory] = useState<string | null>(null)
  const [regionId, setRegionId] = useState<number | null>(null)
  const [maxMembers, setMaxMembers] = useState('10')
  const [locationName, setLocationName] = useState('')
  const [scheduledAt, setScheduledAt] = useState('')
  const [isPaid, setIsPaid] = useState(false)
  const [feeAmount, setFeeAmount] = useState('')
  const [feeDescription, setFeeDescription] = useState('')
  const [isApprovalRequired, setIsApprovalRequired] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const validate = () => {
    if (!title.trim()) { Alert.alert('입력 오류', '모임 이름을 입력해주세요.'); return false }
    if (!categoryId) { Alert.alert('입력 오류', '카테고리를 선택해주세요.'); return false }
    if (!regionId) { Alert.alert('입력 오류', '지역을 선택해주세요.'); return false }
    const max = parseInt(maxMembers)
    if (isNaN(max) || max < 2 || max > 500) { Alert.alert('입력 오류', '최대 인원은 2~500명 사이로 입력해주세요.'); return false }
    return true
  }

  const handleSubmit = async () => {
    if (!user || !profile) {
      Alert.alert('오류', '로그인이 필요합니다.')
      return
    }
    if (!validate()) return

    setSubmitting(true)

    let scheduledAtValue: string | null = null
    if (scheduledAt.trim()) {
      const parsed = new Date(scheduledAt.trim())
      if (!isNaN(parsed.getTime())) {
        scheduledAtValue = parsed.toISOString()
      }
    }

    const { data, error } = await supabase.from('groups').insert({
      title: title.trim(),
      description: description.trim() || null,
      category_id: categoryId,
      region_id: regionId,
      max_members: parseInt(maxMembers),
      location_name: locationName.trim() || null,
      scheduled_at: scheduledAtValue,
      is_paid: isPaid,
      fee_amount: isPaid && feeAmount ? parseInt(feeAmount) : null,
      fee_description: isPaid && feeDescription.trim() ? feeDescription.trim() : null,
      is_approval_required: isApprovalRequired,
      host_id: user.id,
      status: 'recruiting',
      is_public: true,
      is_hidden: false,
    }).select('id').single()

    setSubmitting(false)

    if (error) {
      Alert.alert('오류', '모임 생성 중 문제가 발생했습니다.\n' + error.message)
      return
    }

    Alert.alert('완료', '모임이 생성되었습니다!', [
      { text: '확인', onPress: () => router.replace(`/groups/${data.id}` as any) },
    ])
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>모임 만들기</Text>
        <TouchableOpacity onPress={handleSubmit} disabled={submitting} style={styles.submitBtn}>
          {submitting ? (
            <ActivityIndicator color="#FF6B35" size="small" />
          ) : (
            <Text style={styles.submitText}>완료</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.form}>
          {/* 모임 이름 */}
          <View style={styles.field}>
            <Text style={styles.label}>모임 이름 <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={styles.input}
              placeholder="모임 이름을 입력하세요"
              placeholderTextColor="#9CA3AF"
              value={title}
              onChangeText={setTitle}
              maxLength={50}
            />
          </View>

          {/* 소개 */}
          <View style={styles.field}>
            <Text style={styles.label}>모임 소개</Text>
            <TextInput
              style={[styles.input, styles.textarea]}
              placeholder="모임을 소개해주세요"
              placeholderTextColor="#9CA3AF"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              maxLength={1000}
            />
          </View>

          {/* 카테고리 */}
          <View style={styles.field}>
            <Text style={styles.label}>카테고리 <Text style={styles.required}>*</Text></Text>
            <View style={styles.chipWrap}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.chip, categoryId === cat.id && styles.chipActive]}
                  onPress={() => { setCategoryId(cat.id); setSubCategory(null) }}
                >
                  <Text style={[styles.chipText, categoryId === cat.id && styles.chipTextActive]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {categoryId && SUB_CATEGORIES[categoryId] && (
              <>
                <Text style={[styles.label, { marginTop: 8 }]}>세부 분류</Text>
                <View style={styles.chipWrap}>
                  {SUB_CATEGORIES[categoryId].map((sub) => (
                    <TouchableOpacity
                      key={sub}
                      style={[styles.chip, subCategory === sub && styles.chipActive]}
                      onPress={() => setSubCategory(subCategory === sub ? null : sub)}
                    >
                      <Text style={[styles.chipText, subCategory === sub && styles.chipTextActive]}>
                        {sub}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}
          </View>

          {/* 지역 */}
          <View style={styles.field}>
            <Text style={styles.label}>지역 <Text style={styles.required}>*</Text></Text>
            <View style={styles.chipWrap}>
              {REGIONS.map((r) => (
                <TouchableOpacity
                  key={r.id}
                  style={[styles.chip, regionId === r.id && styles.chipActive]}
                  onPress={() => setRegionId(r.id)}
                >
                  <Text style={[styles.chipText, regionId === r.id && styles.chipTextActive]}>
                    {r.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 최대 인원 */}
          <View style={styles.field}>
            <Text style={styles.label}>최대 인원 <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={[styles.input, styles.inputShort]}
              placeholder="10"
              placeholderTextColor="#9CA3AF"
              value={maxMembers}
              onChangeText={setMaxMembers}
              keyboardType="number-pad"
              maxLength={3}
            />
          </View>

          {/* 모임 장소 */}
          <View style={styles.field}>
            <Text style={styles.label}>모임 장소</Text>
            <TextInput
              style={styles.input}
              placeholder="예: 방콕 스타벅스 실롬점"
              placeholderTextColor="#9CA3AF"
              value={locationName}
              onChangeText={setLocationName}
              maxLength={100}
            />
          </View>

          {/* 모임 일시 */}
          <View style={styles.field}>
            <Text style={styles.label}>모임 일시</Text>
            <TextInput
              style={styles.input}
              placeholder="예: 2025-12-25 18:00"
              placeholderTextColor="#9CA3AF"
              value={scheduledAt}
              onChangeText={setScheduledAt}
            />
          </View>

          {/* 구분선 */}
          <View style={styles.divider} />

          {/* 유료 여부 */}
          <View style={styles.switchRow}>
            <View>
              <Text style={styles.switchLabel}>유료 모임</Text>
              <Text style={styles.switchDesc}>참가비가 있는 모임</Text>
            </View>
            <Switch
              value={isPaid}
              onValueChange={setIsPaid}
              trackColor={{ false: '#E5E7EB', true: '#FF6B35' }}
              thumbColor="#fff"
            />
          </View>

          {isPaid && (
            <>
              <View style={styles.field}>
                <Text style={styles.label}>참가비 (원)</Text>
                <TextInput
                  style={[styles.input, styles.inputShort]}
                  placeholder="30000"
                  placeholderTextColor="#9CA3AF"
                  value={feeAmount}
                  onChangeText={setFeeAmount}
                  keyboardType="number-pad"
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>참가비 안내</Text>
                <TextInput
                  style={styles.input}
                  placeholder="예: 현장에서 결제"
                  placeholderTextColor="#9CA3AF"
                  value={feeDescription}
                  onChangeText={setFeeDescription}
                  maxLength={200}
                />
              </View>
            </>
          )}

          {/* 승인 필요 여부 */}
          <View style={styles.switchRow}>
            <View>
              <Text style={styles.switchLabel}>승인 후 참가</Text>
              <Text style={styles.switchDesc}>호스트가 참가 신청을 승인합니다</Text>
            </View>
            <Switch
              value={isApprovalRequired}
              onValueChange={setIsApprovalRequired}
              trackColor={{ false: '#E5E7EB', true: '#FF6B35' }}
              thumbColor="#fff"
            />
          </View>
        </View>
      </ScrollView>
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
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#1A1A1A' },
  submitBtn: { width: 60, alignItems: 'flex-end', justifyContent: 'center', height: 40 },
  submitText: { fontSize: 16, fontWeight: '700', color: '#FF6B35' },
  form: { padding: 20, gap: 20 },
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151' },
  required: { color: '#EF4444' },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1A1A1A',
    backgroundColor: '#F9FAFB',
  },
  inputShort: { width: 120 },
  textarea: { height: 100, paddingTop: 12 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipActive: { backgroundColor: '#FFF3EE', borderColor: '#FF6B35' },
  chipText: { fontSize: 13, color: '#6B7280', fontWeight: '500' },
  chipTextActive: { color: '#FF6B35', fontWeight: '600' },
  divider: { height: 1, backgroundColor: '#F3F4F6' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  switchLabel: { fontSize: 15, fontWeight: '600', color: '#1A1A1A' },
  switchDesc: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
})
