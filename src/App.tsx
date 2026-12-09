import BottomButton from './components/BottomButton';

export default function App() {
  return (
    <div style={{ padding: 20, paddingBottom: 80 }}>
      <h1>Шаверма</h1>
      <BottomButton text="Продолжить" onClick={() => console.info('[mock] Нижняя кнопка нажата')} />
    </div>
  );
}