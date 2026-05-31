import { View, Text, StyleSheet, SafeAreaView } from 'react-native'
import { useTranslation } from 'react-i18next'

export default function MessagesScreen() {
  const { t } = useTranslation()
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('dm.title')}</Text>
      </View>
      <View style={styles.body}>
        <Text style={styles.placeholder}>🚧 쪽지 구현 중...</Text>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  title: { fontSize: 22, fontWeight: '700', color: '#1A1A1A' },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  placeholder: { fontSize: 16, color: '#9CA3AF' },
})
