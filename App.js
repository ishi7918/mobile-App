import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Speech from 'expo-speech';

const lessons = [
  {
    id: 'fr-1',
    title: 'French A1: Basics',
    level: 'Beginner',
    theme: 'Travel',
    words: [
      { label: 'Bonjour', translation: 'Hello', sentence: 'Bonjour! Je m’appelle Ana.', image: 'https://images.unsplash.com/photo-1529070538774-1843cb3265df?auto=format&fit=crop&w=600&q=60' },
      { label: 'Merci', translation: 'Thank you', sentence: 'Merci pour votre aide.', image: 'https://images.unsplash.com/photo-1590152220489-cd718c4a395d?auto=format&fit=crop&w=600&q=60' },
      { label: 'Pomme', translation: 'Apple', sentence: 'Je mange une pomme rouge.', image: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=600&q=60' },
    ],
    conversations: [
      {
        q: 'Bonjour, comment ça va?',
        a: 'Très bien, merci. Et toi?',
      },
      {
        q: 'Où est la station?',
        a: 'À deux rues d’ici.',
      },
    ],
  },
  {
    id: 'es-1',
    title: 'Spanish A1: Everyday',
    level: 'Beginner',
    theme: 'Food',
    words: [
      { label: 'Hola', translation: 'Hello', sentence: 'Hola, ¿cómo estás?', image: 'https://images.unsplash.com/photo-1570197786792-d8e9d08b5018?auto=format&fit=crop&w=600&q=60' },
      { label: 'Gracias', translation: 'Thank you', sentence: 'Gracias por venir.', image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=60' },
      { label: 'Agua', translation: 'Water', sentence: 'Quiero un vaso de agua.', image: 'https://images.unsplash.com/photo-1506089676908-3592f7389d4d?auto=format&fit=crop&w=600&q=60' },
    ],
    conversations: [
      {
        q: '¿Dónde está el baño?',
        a: 'Está al final del pasillo.',
      },
      {
        q: '¿Cuánto cuesta?',
        a: 'Cuesta diez euros.',
      },
    ],
  },
];

const initialState = {
  coins: 120,
  streak: 4,
  lessonProgress: 0,
};

const Card = ({ item, onPronounce }) => {
  const anim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 450,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [anim, item]);

  return (
    <Animated.View style={[styles.card, { opacity: anim, transform: [{ scale: anim }] }]}>      
      <Image source={{ uri: item.image }} style={styles.cardImage} />
      <Text style={styles.cardWord}>{item.label}</Text>
      <Text style={styles.cardTrans}>{item.translation}</Text>
      <Text style={styles.cardSentence}>{item.sentence}</Text>
      <Pressable style={styles.speakerButton} onPress={() => onPronounce(item.label)}>
        <Text style={styles.speakerText}>🔈 Pronounce</Text>
      </Pressable>
    </Animated.View>
  );
};

const QuizGame = ({ lesson, onFinish, onEarn }) => {
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState(null);

  const question = lesson.words[index];
  const options = useMemo(() => {
    const a = lesson.words.map((w) => w.translation);
    return shuffle([...a]).slice(0, 3).concat(question.translation).sort(() => Math.random() - 0.5);
  }, [lesson.words, question]);

  const checkAnswer = (choice) => {
    const correct = choice === question.translation;
    setResult(correct ? 'Correct!' : `Oops! Correct: ${question.translation}`);
    if (correct) onEarn(10);

    setTimeout(() => {
      setResult(null);
      if (index + 1 >= lesson.words.length) {
        onFinish();
      } else {
        setIndex((s) => s + 1);
      }
    }, 900);
  };

  return (
    <View style={styles.gameContainer}>
      <Text style={styles.subheading}>Quiz (10 points each)</Text>
      <Text style={styles.question}>«{question.label}» means:</Text>
      {options.map((opt) => (
        <Pressable key={opt} style={styles.option} onPress={() => checkAnswer(opt)}>
          <Text style={styles.optionText}>{opt}</Text>
        </Pressable>
      ))}
      {result && <Text style={styles.resultText}>{result}</Text>}
      <Text style={styles.progressNote}>Question {index + 1}/{lesson.words.length}</Text>
    </View>
  );
};

const MatchGame = ({ lesson, onFinish, onEarn }) => {
  const [pairs, setPairs] = useState(() => makePairs(lesson.words));
  const [selected, setSelected] = useState([]);
  const [message, setMessage] = useState('Tap word + translation');

  const tryMatch = (card) => {
    if (selected.some((s) => s.id === card.id)) return;
    const next = [...selected, card];
    setSelected(next);

    if (next.length === 2) {
      const [a, b] = next;
      if (a.right === b.id || b.right === a.id) {
        setMessage('Nice! 👍');
        onEarn(15);
        setPairs(pairs.map((p) => (p.id === a.id || p.id === b.id ? { ...p, matched: true } : p)));
      } else {
        setMessage('Try again ✨');
      }
      setTimeout(() => {
        setSelected([]);
        if (pairs.filter((p) => p.matched).length + 2 >= pairs.length) {
          onFinish();
        }
      }, 500);
    }
  };

  return (
    <View style={styles.gameContainer}>
      <Text style={styles.subheading}>Matching Game</Text>
      <View style={styles.matchGrid}>
        {pairs.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => !item.matched && tryMatch(item)}
            style={[styles.matchCard, item.matched ? styles.matchCardDone : null, selected.some((s) => s.id === item.id) ? styles.matchCardSelected : null]}
          >
            <Text style={styles.matchText}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.resultText}>{message}</Text>
    </View>
  );
};

const shuffle = (arr) => arr.sort(() => Math.random() - 0.5);

const makePairs = (words) => {
  const left = words.map((w, i) => ({ id: `l-${i}`, label: w.label, right: `r-${i}`, matched: false }));
  const right = words.map((w, i) => ({ id: `r-${i}`, label: w.translation, right: `l-${i}`, matched: false }));
  return shuffle([...left, ...right]);
};

export default function App() {
  const [screen, setScreen] = useState('home');
  const [activeLesson, setActiveLesson] = useState(lessons[0]);
  const [vocabIndex, setVocabIndex] = useState(0);
  const [state, setState] = useState(initialState);
  const [toast, setToast] = useState('Welcome to your daily language mission!');

  const currentWord = activeLesson.words[vocabIndex];

  const speak = useCallback((text) => {
    Speech.speak(text, { language: activeLesson.id.startsWith('fr') ? 'fr-FR' : 'es-ES', rate: 0.95 });
  }, [activeLesson.id]);

  const handleNextWord = () => {
    setVocabIndex((i) => (i + 1) % activeLesson.words.length);
  };

  const doEarn = (amount) => {
    setState((prev) => ({ ...prev, coins: prev.coins + amount }));
    setToast(`+${amount} XP  |  Keep the streak!`);
  };

  const completeMini = useCallback(() => {
    setState((prev) => ({ ...prev, streak: prev.streak + 1, lessonProgress: Math.min(100, prev.lessonProgress + 20) }));
    setToast('Great job! Lesson progress updated ✅');
  }, []);

  if (screen === 'home') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>LangVenture</Text>
            <Text style={styles.subtitle}>Learn fast, stay motivated.</Text>
          </View>
          <View style={styles.chipsRow}>
            <Text style={styles.chip}>💎 {state.coins}</Text>
            <Text style={styles.chip}>🔥 {state.streak} day streak</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.progressCard}>
            <Text style={styles.progressText}>Learning path</Text>
            <View style={styles.progressBarBackground}> 
              <View style={[styles.progressBarFill, { width: `${state.lessonProgress}%` }]} />
            </View>
            <Text style={styles.progressCaption}>{state.lessonProgress}% complete</Text>
          </View>

          {lessons.map((lesson) => (
            <Pressable key={lesson.id} style={styles.lessonCard} onPress={() => {setActiveLesson(lesson); setScreen('lesson'); setVocabIndex(0);}}>
              <Text style={styles.lessonTitle}>{lesson.title}</Text>
              <View style={styles.lessonMeta}><Text style={styles.badge}>{lesson.level}</Text><Text style={styles.metaText}>{lesson.theme}</Text></View>
            </Pressable>
          ))}

          <View style={styles.missionBox}>
            <Text style={styles.missionTitle}>Daily mission</Text>
            <Text style={styles.missionDetail}>Complete 2 minis (quiz + match) and hear 5 words aloud.</Text>
            <Pressable style={styles.missionButton} onPress={() => setScreen('lesson')}>
              <Text style={styles.missionButtonText}>Start now</Text>
            </Pressable>
          </View>

          <Text style={styles.toast}>{toast}</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <View style={styles.topNav}>
        <Pressable onPress={() => setScreen('home')}>
          <Text style={styles.navBack}>{'← Home'}</Text>
        </Pressable>
        <Text style={styles.screenTitle}>{activeLesson.title}</Text>
        <Text style={styles.navBack} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.subheading}>Visual vocabulary</Text>
        <Card item={currentWord} onPronounce={speak} />
        <Pressable style={styles.nextButton} onPress={handleNextWord}><Text style={styles.nextButtonText}>Next word</Text></Pressable>

        <View style={styles.section}>   
          <Text style={styles.subheading}>Sentence builder</Text>
          <Text style={styles.explainText}>Listen, repeat, and trace meaning:</Text>
          {activeLesson.words.map((w) => (
            <View key={w.label} style={styles.sentenceRow}>
              <Text style={styles.sentenceText}>• {w.sentence}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}> 
          <Text style={styles.subheading}>Real-life conversation</Text>
          {activeLesson.conversations.map((c, i) => (
            <View key={`${c.q}-${i}`} style={styles.convRow}>
              <Text style={styles.qText}>{c.q}</Text>
              <Text style={styles.aText}>{c.a}</Text>
            </View>
          ))}
        </View>

        {screen === 'lesson' && (
          <>
            <QuizGame lesson={activeLesson} onFinish={completeMini} onEarn={doEarn} />
            <MatchGame lesson={activeLesson} onFinish={completeMini} onEarn={doEarn} />
          </>
        )}

        <Text style={styles.toast}>{toast}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f4f8ff' },
  header: { padding: 20, backgroundColor: '#ffffff', borderBottomWidth: 1, borderColor: '#e8eef7' },
  title: { fontSize: 28, fontWeight: '800', color: '#2f3b7a' },
  subtitle: { marginTop: 4, color: '#5f6b95' },
  chipsRow: { flexDirection: 'row', marginTop: 12, gap: 8 },
  chip: { backgroundColor: '#eef2ff', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, color: '#2f3b7a', fontWeight: '700', marginRight: 8 },
  body: { padding: 16, paddingBottom: 32 },
  progressCard: { backgroundColor: '#fff', borderRadius: 18, padding: 16, marginVertical: 12, shadowColor: '#1151cc', shadowOpacity: 0.08, shadowRadius: 12 },
  progressText: { fontWeight: '700', color: '#1a2a6d', marginBottom: 8 },
  progressBarBackground: { backgroundColor: '#dde6ff', height: 10, borderRadius: 999, overflow: 'hidden' },
  progressBarFill: { backgroundColor: '#4867f1', height: '100%' },
  progressCaption: { marginTop: 8, color: '#6576a8' },
  lessonCard: { backgroundColor: '#fff', borderRadius: 14, marginVertical: 8, padding: 14, borderColor: '#e0e9ff', borderWidth: 1 },
  lessonTitle: { fontWeight: '700', fontSize: 17, color: '#2a3d8b' },
  lessonMeta: { flexDirection: 'row', marginTop: 8, gap: 8, alignItems: 'center' },
  badge: { backgroundColor: '#d2e5ff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, color: '#1a3f9c', fontSize: 12, fontWeight: '700' },
  metaText: { color: '#5b6e99', fontSize: 13 },
  missionBox: { marginTop: 14, backgroundColor: '#eaf5ff', padding: 14, borderRadius: 12 },
  missionTitle: { fontSize: 16, fontWeight: '700', color: '#2f4ba0' },
  missionDetail: { marginTop: 6, color: '#4b6296' },
  missionButton: { marginTop: 12, backgroundColor: '#4478ff', paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  missionButtonText: { color: '#fff', fontWeight: '700' },
  toast: { marginTop: 14, color: '#5a6b94', fontSize: 13, textAlign: 'center' },
  topNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, backgroundColor: '#1d3f9f' },
  navBack: { color: '#cfdcff', fontSize: 16, fontWeight: '700' },
  screenTitle: { color: '#fff', fontWeight: '800', fontSize: 18 },
  subheading: { fontSize: 18, fontWeight: '800', color: '#213b84', marginTop: 14 },
  card: { marginTop: 12, backgroundColor: '#fff', borderRadius: 16, padding: 14, shadowColor: '#213b84', shadowOpacity: 0.1, shadowRadius: 12, elevation: 3 },
  cardImage: { width: '100%', aspectRatio: 4 / 3, borderRadius: 12, marginBottom: 8 },
  cardWord: { fontSize: 24, fontWeight: '800', color: '#1e317f' },
  cardTrans: { fontSize: 16, color: '#4261a8', marginTop: 3 },
  cardSentence: { marginTop: 8, color: '#5c6f98' },
  speakerButton: { marginTop: 10, backgroundColor: '#eaf1ff', padding: 10, borderRadius: 10, alignItems: 'center' },
  speakerText: { color: '#2a4da6', fontWeight: '700' },
  nextButton: { marginTop: 10, backgroundColor: '#31a1ff', borderRadius: 10, padding: 12, alignItems: 'center' },
  nextButtonText: { color: '#fff', fontWeight: '700' },
  section: { marginTop: 18 },
  explainText: { color: '#556c9f', marginVertical: 8 },
  sentenceRow: { backgroundColor: '#f5f9ff', borderRadius: 10, padding: 8, marginBottom: 6 },
  sentenceText: { color: '#344d8c' },
  convRow: { backgroundColor: '#ffffff', borderRadius: 10, borderWidth: 1, borderColor: '#e7efff', padding: 10, marginTop: 8 },
  qText: { fontWeight: '700', color: '#1c376e' },
  aText: { color: '#4d6a96', marginTop: 4 },
  gameContainer: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginTop: 16, borderWidth: 1, borderColor: '#dee8ff' },
  question: { fontWeight: '700', marginTop: 8, color: '#2a3f91' },
  option: { marginTop: 10, backgroundColor: '#eef4ff', borderRadius: 10, padding: 10 },
  optionText: { color: '#23417c' },
  progressNote: { marginTop: 10, color: '#5e72a5' },
  resultText: { marginTop: 12, color: '#2f539a', fontWeight: '700' },
  matchGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 10 },
  matchCard: { width: '47%', marginBottom: 8, padding: 10, borderRadius: 10, backgroundColor: '#eef4ff', borderWidth: 1, borderColor: '#d5e5ff' },
  matchCardDone: { backgroundColor: '#dff7df', borderColor: '#9dde9d' },
  matchCardSelected: { borderColor: '#4478ff', borderWidth: 2 },
  matchText: { color: '#17387a', fontWeight: '700' },
});
