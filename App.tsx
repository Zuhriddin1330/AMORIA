import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Animated, Dimensions, Image, ImageBackground, KeyboardAvoidingView,
  Modal, Platform, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet,
  Text, TextInput, View
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from './lib/supabase';

const { width } = Dimensions.get('window');
const W = width - 40;
const C = {
  bg: '#FFF2F6', paper: '#FFFFFF', ink: '#30232C', muted: '#796B75',
  rose: '#DF78A2', roseDark: '#CB477E', blush: '#F8DCE8', blush2: '#FCE6EF',
  gold: '#B89A6A', line: '#EDE4DC', green: '#557A62', dark: '#493A35'
};
const dresses = [
  { id:'1', name:'Royal Princess', style:'Malika', price:5500000, rent:850000, image:require('./assets/images/amoria-dress-lace-ballgown.jpg'), desc:'Nozik dantel, nafis korsaj va hashamatli etak. Unutilmas kuningiz uchun romantik tanlov.', sizes:['S','M','L'], tag:'BESTSELLER' },
  { id:'2', name:'Elegant Lace', style:'Mermaid', price:4800000, rent:750000, image:require('./assets/images/amoria-dress-lace-mermaid.jpg'), desc:'Qomatni nafis ta’kidlaydigan mermaid silueti va qo‘lda ishlangan dantel detallari.', sizes:['XS','S','M'], tag:'YANGI' },
  { id:'3', name:'Luxury Satin', style:'Atlas', price:6200000, rent:950000, image:require('./assets/images/amoria-dress-satin-princess.jpg'), desc:'Yumshoq atlasning sokin jilosi va minimalistik malika silueti.', sizes:['S','M','L','XL'], tag:'PREMIUM' },
  { id:'4', name:'Royal Lace', style:'Classic', price:5900000, rent:900000, image:require('./assets/images/amoria-dress-royal-lace.jpg'), desc:'Klassik kelinlik an’analarini zamonaviy nafislik bilan uyg‘unlashtirgan libos.', sizes:['S','M','L'], tag:'TANLOV' },
];
const salons = [
  { id:'s1', name:'Royal Bridal Studio', area:'Toshkent · Yunusobod', rating:'4.9', desc:'Premium kelinlik liboslari va individual fitting xizmati.' },
  { id:'s2', name:'Élan Wedding House', area:'Toshkent · Mirzo Ulug‘bek', rating:'4.8', desc:'Zamonaviy va klassik liboslar kolleksiyasi.' },
  { id:'s3', name:'Amore Boutique', area:'Toshkent · Yakkasaroy', rating:'4.9', desc:'Nafis dizaynlar va shaxsiy stilist maslahati.' },
];
const money = (n:number) => `${n.toLocaleString('ru-RU')} so‘m`;
type Dress = typeof dresses[number];
type Booking = { id:string; dress:string; salon:string; date:string; type:string; status:string };
const tabs = [
  { id:'home', icon:'⌂', label:'Bosh sahifa' },
  { id:'favorites', icon:'♡', label:'Sevimlilar' },
  { id:'bookings', icon:'▣', label:'Bronlarim' },
  { id:'salons', icon:'⌖', label:'Salonlar' },
  { id:'profile', icon:'♙', label:'Profil' },
];

function Btn({title,onPress,secondary=false,small=false}:any) {
  return <Pressable onPress={onPress} style={({pressed})=>[styles.btn,secondary&&styles.btnSecondary,small&&styles.btnSmall,pressed&&{opacity:.82,transform:[{scale:.985}]}]}>
    <Text style={[styles.btnText,secondary&&styles.btnSecondaryText,small&&{fontSize:11}]}>{title}</Text>
  </Pressable>;
}
function SectionTitle({title,action,onAction}:any) {
  return <View style={styles.sectionHead}><Text style={styles.sectionTitle}>{title}</Text>{action?<Pressable onPress={onAction}><Text style={styles.link}>{action} ›</Text></Pressable>:null}</View>;
}
function Pill({children,active,onPress}:any) {
  return <Pressable onPress={onPress} style={[styles.pill,active&&styles.pillActive]}><Text style={[styles.pillText,active&&styles.pillTextActive]}>{children}</Text></Pressable>;
}

export default function App() {
  const [page,setPage]=useState('home');
  const [favorites,setFavorites]=useState<string[]>([]);
  const [bookings,setBookings]=useState<Booking[]>([]);
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('Barchasi');
  const [selected,setSelected]=useState<Dress|null>(null);
  const [photo,setPhoto]=useState<string|null>(null);
  const [model,setModel]=useState('Model 01');
  const [tryDress,setTryDress]=useState('1');
  const [name,setName]=useState('');
  const [phone,setPhone]=useState('');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [authMode,setAuthMode]=useState<'signup'|'signin'>('signup');
  const [authBusy,setAuthBusy]=useState(false);
  const [signed,setSigned]=useState(false);
  const [role,setRole]=useState('kelin');
  const [modal,setModal]=useState<'booking'|'checkout'|'auth'|null>(null);
  const [bookingDate,setBookingDate]=useState('');
  const [orderType,setOrderType]=useState('Ijaraga olish');
  const [payType,setPayType]=useState('Salonda to‘lash');
  const [salon,setSalon]=useState(salons[0]);
  const [toast,setToast]=useState('');
  const fade=useRef(new Animated.Value(1)).current;
  const [heroIndex,setHeroIndex]=useState(0);
  const heroFade=useRef(new Animated.Value(1)).current;
  useEffect(()=>{if(page!=='home')return; const timer=setInterval(()=>{Animated.timing(heroFade,{toValue:0,duration:250,useNativeDriver:true}).start(({finished})=>{if(finished){setHeroIndex(i=>(i+1)%dresses.length);Animated.timing(heroFade,{toValue:1,duration:400,useNativeDriver:true}).start();}});},5000);return ()=>{clearInterval(timer);heroFade.stopAnimation();heroFade.setValue(1);};},[page,heroFade]);

  useEffect(()=>{
    let active=true;

    const loadProfile=async(user:any)=>{
      const {data}=await supabase
        .from('profiles')
        .select('full_name, phone')
        .eq('id',user.id)
        .maybeSingle();

      if(!active) return;
      setName(data?.full_name || user.user_metadata?.full_name || '');
      setPhone(data?.phone || user.user_metadata?.phone || '');
    };

    (async()=>{
      try {
        const f=await AsyncStorage.getItem('amoria:favorites');
        const b=await AsyncStorage.getItem('amoria:bookings');
        if(f && active) setFavorites(JSON.parse(f));
        if(b && active) setBookings(JSON.parse(b));

        const {data,error}=await supabase.auth.getSession();
        if(error) throw error;

        if(!active) return;
        setSigned(!!data.session);

        if(data.session) await loadProfile(data.session.user);
      } catch(error:any) {
        console.log('AMORIA boshlangich yuklash:',error.message);
      }
    })();

    const {data:{subscription}}=supabase.auth.onAuthStateChange(
      (_event,session)=>{
        if(active) setSigned(!!session);
      }
    );

    return ()=>{
      active=false;
      subscription.unsubscribe();
    };
  },[]);
  const notify=(m:string)=>{setToast(m);setTimeout(()=>setToast(''),2300);};
  const go=(p:string)=>{setSelected(null);setPage(p);setSearch('');Animated.sequence([Animated.timing(fade,{toValue:.35,duration:80,useNativeDriver:true}),Animated.timing(fade,{toValue:1,duration:240,useNativeDriver:true})]).start();};
  const toggleFav=async(id:string)=>{const n=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];setFavorites(n);await AsyncStorage.setItem('amoria:favorites',JSON.stringify(n));notify(favorites.includes(id)?'Sevimlilardan olib tashlandi':'Sevimlilarga saqlandi');};
  const filtered=useMemo(()=>dresses.filter(d=>(page!=='favorites'||favorites.includes(d.id))&&(filter==='Barchasi'||d.style===filter)&&(d.name.toLowerCase().includes(search.toLowerCase())||d.style.toLowerCase().includes(search.toLowerCase()))),[page,favorites,filter,search]);
  const pickPhoto=async()=>{const p=await ImagePicker.requestMediaLibraryPermissionsAsync();if(!p.granted){Alert.alert('Ruxsat kerak','Surat tanlash uchun galereyaga ruxsat bering.');return;}const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:false,quality:.9});if(!r.canceled)setPhoto(r.assets[0].uri);};
  const saveUser=async()=>{
    if(authBusy) return;

    const cleanEmail=email.trim().toLowerCase();

    if(!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)){
      notify('Email manzilini to‘g‘ri kiriting');
      return;
    }

    if(password.length<8){
      notify('Parol kamida 8 ta belgidan iborat bo‘lsin');
      return;
    }

    if(authMode==='signup'){
      if(name.trim().length<2 || phone.replace(/\D/g,'').length<9){
        notify('Ism va telefon raqamini to‘g‘ri kiriting');
        return;
      }
    }

    setAuthBusy(true);

    try {
      if(authMode==='signup'){
        const {data,error}=await supabase.auth.signUp({
          email:cleanEmail,
          password,
          options:{
            data:{
              full_name:name.trim(),
              phone:phone.trim()
            }
          }
        });

        if(error) throw error;

        if(data.session && data.user){
          const {error:profileError}=await supabase
            .from('profiles')
            .update({
              full_name:name.trim(),
              phone:phone.trim()
            })
            .eq('id',data.user.id);

          if(profileError) throw profileError;

          setSigned(true);
          setModal(null);
          notify(role==='salon'
            ? 'Hisob yaratildi. Salon hamkorligi admin tasdig‘ini talab qiladi.'
            : 'Xush kelibsiz, '+name+'!');
        } else {
          setModal(null);
          notify('Emailingizga tasdiqlash xabari yuborildi. Emailni tekshiring.');
        }
      } else {
        const {data,error}=await supabase.auth.signInWithPassword({
          email:cleanEmail,
          password
        });

        if(error) throw error;

        const {data:profile,error:profileError}=await supabase
          .from('profiles')
          .select('full_name, phone')
          .eq('id',data.user.id)
          .maybeSingle();

        if(profileError) throw profileError;

        setName(profile?.full_name || data.user.user_metadata?.full_name || '');
        setPhone(profile?.phone || data.user.user_metadata?.phone || '');
        setSigned(true);
        setModal(null);
        notify('AMORIA hisobingizga xush kelibsiz!');
      }
    } catch(error:any) {
      notify(error.message || 'Xatolik yuz berdi. Qayta urinib ko‘ring.');
    } finally {
      setAuthBusy(false);
    }
  };
  const createBooking=async()=>{if(!bookingDate.trim()){notify('Iltimos, sanani kiriting');return;}const b=[{id:Date.now().toString(),dress:selected?.name||'Ko‘ylak tanlash kerak',salon:salon.name,date:bookingDate,type:orderType+' · '+payType,status:'Kutilmoqda'},...bookings];setBookings(b);await AsyncStorage.setItem('amoria:bookings',JSON.stringify(b));setModal(null);setSelected(null);notify('So‘rovingiz saqlandi');};
  const openBooking=(d:Dress)=>{setSelected(d);setModal('booking');};
  const Header=()=> <View style={styles.header}><View><Text style={styles.brand}>AMORIA<Text style={styles.brandDot}>.</Text></Text><Text style={styles.brandSub}>YOUR WEDDING, YOUR MOMENT</Text></View><Pressable onPress={()=>go('favorites')} style={styles.headerIcon}><Text style={{fontSize:21,color:C.rose}}>♡</Text>{favorites.length>0&&<View style={styles.dot}/>}</Pressable></View>;
  const DressCard=({d,large=false}:{d:Dress,large?:boolean})=><Pressable onPress={()=>setSelected(d)} style={[styles.dressCard,large&&{width:width*.68}]}>
    <View style={styles.imageWrap}><Image source={d.image} style={[styles.dressImg,large&&{height:310}]} /><View style={styles.tag}><Text style={styles.tagText}>{d.tag}</Text></View><Pressable onPress={()=>toggleFav(d.id)} style={styles.heart}><Text style={{fontSize:21,color:favorites.includes(d.id)?C.rose:'#6C5A53'}}>{favorites.includes(d.id)?'♥':'♡'}</Text></Pressable></View>
    <View style={styles.dressMeta}><Text style={styles.dressName}>{d.name}</Text><Text style={styles.muted}>{d.style} · {d.sizes.join(' / ')}</Text><Text style={styles.price}>{money(d.price)}</Text><Text style={styles.rentPrice}>Ijara: {money(d.rent)}</Text></View>
  </Pressable>;
  const detail=selected&&!modal?<Modal visible transparent animationType="slide" onRequestClose={()=>setSelected(null)}><View style={styles.modalShade}><View style={styles.detailSheet}><Pressable style={styles.close} onPress={()=>setSelected(null)}><Text style={styles.closeText}>×</Text></Pressable><ScrollView showsVerticalScrollIndicator={false}><Image source={selected.image} style={styles.detailImage}/><View style={{padding:22}}><Text style={styles.eyebrow}>AMORIA COLLECTION</Text><Text style={styles.detailTitle}>{selected.name}</Text><Text style={styles.muted}>{selected.style} · O‘lchamlar: {selected.sizes.join(', ')}</Text><Text style={styles.priceLarge}>{money(selected.price)}</Text><Text style={styles.rentPrice}>Ijaraga: {money(selected.rent)}</Text><Text style={styles.body}>{selected.desc}</Text><View style={styles.choiceRow}><Pill active={orderType==='Ijaraga olish'} onPress={()=>setOrderType('Ijaraga olish')}>Ijaraga olish</Pill><Pill active={orderType==='Sotib olish'} onPress={()=>setOrderType('Sotib olish')}>Sotib olish</Pill></View><Btn title="Salon yoki ko‘rish vaqtini bron qilish" onPress={()=>openBooking(selected)}/><Btn title="AI bilan kiyib ko‘rish ✨" secondary onPress={()=>{setTryDress(selected.id);setSelected(null);go('tryon');}}/></View></ScrollView></View></View></Modal>:null;
  const Home=()=> <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:28}}>
    <View style={styles.hero}><Animated.View style={{flex:1,opacity:heroFade}}><ImageBackground source={dresses[heroIndex].image} imageStyle={styles.heroImage} style={styles.heroBg}><View style={styles.heroOverlay}/><View style={styles.heroCopy}><Text style={styles.heroKicker}>♕  AMORIA</Text><Text style={styles.heroTitle}>Sizning eng go‘zal kuningiz uchun ♡</Text><Btn title="AI Kiyintirish  ✧  →" onPress={()=>go('tryon')}/></View></ImageBackground></Animated.View></View>
    <View style={styles.pad}><View style={styles.choiceRow}><View style={{flex:1}}><Btn title="⌖  Eng yaqin salonlar" secondary onPress={()=>go('salons')}/></View><View style={{flex:1}}><Btn title="▣  Uchrashuv bron qilish" secondary onPress={()=>go('salons')}/></View></View>
    <SectionTitle title="Mashhur uslublar" action="Barchasi" onAction={()=>go('catalog')}/>
    <View style={{flexDirection:'row',gap:8}}>{dresses.map(d=><Pressable key={d.id} style={{flex:1}} onPress={()=>{setFilter(d.style);go('catalog')}}><Image source={d.image} style={{width:'100%',height:115,borderRadius:12}}/><Text style={{fontSize:10,textAlign:'center',marginTop:6,color:C.ink}}>{d.style}</Text></Pressable>)}</View>
    <SectionTitle title="Kelinlik liboslari" action="Barchasi" onAction={()=>{setFilter('Barchasi');go('catalog')}}/>
    <View style={styles.grid}>{dresses.map(d=><View key={d.id} style={{width:(W-16)/3}}><DressCard d={d}/></View>)}</View>
    <Pressable style={styles.aiFeature} onPress={()=>go('tryon')}><View style={{flex:1}}><Text style={styles.aiFeatureTitle}>AI Kiyintirish</Text><Text style={styles.body}>O‘zingizga mos libosni sinab ko‘ring!</Text></View><Text style={styles.sparkle}>✧</Text></Pressable>
    </View></ScrollView>;
  const Catalog=()=> <ScrollView contentContainerStyle={styles.pad} showsVerticalScrollIndicator={false}><Text style={styles.eyebrow}>AMORIA COLLECTION</Text><Text style={styles.pageTitle}>Kelinlik liboslari ♡</Text><Text style={styles.body}>Har bir detalda nafislik. O‘zingizga mos uslubni tanlang.</Text><View style={styles.searchBox}><Text style={{fontSize:18,color:C.muted}}>⌕</Text><TextInput value={search} onChangeText={setSearch} placeholder="Ko‘ylak yoki uslub qidirish..." placeholderTextColor="#A99A92" style={styles.searchInput}/></View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,marginBottom:18}}>{['Barchasi','Malika','Mermaid','Atlas','Classic'].map(x=><Pill key={x} active={filter===x} onPress={()=>setFilter(x)}>{x}</Pill>)}</ScrollView><View style={styles.grid}>{filtered.map(d=><View key={d.id} style={{width:(W-16)/3}}><DressCard d={d}/></View>)}</View>{filtered.length===0&&<Text style={styles.empty}>Bu qidiruv bo‘yicha libos topilmadi.</Text>}</ScrollView>;
  const TryOn=()=> <ScrollView contentContainerStyle={styles.pad} showsVerticalScrollIndicator={false}><Text style={styles.eyebrow}>MAGIC MIRROR</Text><Text style={styles.pageTitle}>O‘zingizda sinab ko‘ring.</Text><Text style={styles.body}>Suratingizni yuklang yoki tayyor modelni tanlang. So‘ng libosni belgilang.</Text><View style={styles.tryCard}><Text style={styles.tryLabel}>1 · SURAT YOKI MODEL</Text><View style={styles.tryOptions}><Pressable onPress={pickPhoto} style={[styles.tryOption,photo&&styles.tryOptionActive]}>{photo?<Image source={{uri:photo}} style={styles.tryPhoto}/>:<><Text style={styles.tryIcon}>＋</Text><Text style={styles.tryOptionTitle}>Mening suratim</Text><Text style={styles.muted}>Galereyadan tanlash</Text></>}</Pressable><Pressable onPress={()=>{setPhoto(null);setModel(model==='Model 01'?'Model 02':'Model 01');}} style={[styles.tryOption,!photo&&styles.tryOptionActive]}><Text style={styles.tryIcon}>♙</Text><Text style={styles.tryOptionTitle}>{model}</Text><Text style={styles.muted}>Tayyor model</Text></Pressable></View><Text style={styles.tryLabel}>2 · KO‘YLAKNI TANLANG</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10}}>{dresses.map(d=><Pressable key={d.id} onPress={()=>setTryDress(d.id)} style={[styles.miniDress,tryDress===d.id&&styles.miniDressActive]}><Image source={d.image} style={styles.miniImage}/><Text numberOfLines={1} style={styles.miniName}>{d.name}</Text></Pressable>)}</ScrollView><View style={styles.tryNotice}><Text style={styles.tryNoticeTitle}>AI kiyintirish</Text><Text style={styles.body}>Hozir surat va libos tanlash interfeysi tayyor. Haqiqiy AI natijasi serverdagi virtual try-on provayderi ulangandan keyin yaratiladi.</Text></View><Btn title="AI kiyintirishni boshlash" onPress={()=>Alert.alert('AI xizmati ulanmoqda','Haqiqiy kiyintirish uchun server va AI provayderini ulash kerak. Hozircha bu tugma demo holatida.')}/></View></ScrollView>;
  const Salons=()=> <ScrollView contentContainerStyle={styles.pad}><Text style={styles.eyebrow}>OUR PARTNERS</Text><Text style={styles.pageTitle}>Go‘zallik manzillari.</Text><Text style={styles.body}>O‘zingizga mos salonni toping va uchrashuv vaqtini belgilang.</Text><View style={styles.searchBox}><Text>⌕</Text><TextInput placeholder="Salon yoki tuman qidirish..." value={search} onChangeText={setSearch} style={styles.searchInput}/></View>{salons.filter(s=>(s.name+s.area).toLowerCase().includes(search.toLowerCase())).map(s=><Pressable key={s.id} onPress={()=>{setSalon(s);go('salonDetail')}} style={styles.salonLarge}><View style={styles.salonBanner}><Text style={styles.salonBannerText}>AMORIA PARTNER</Text><Text style={{fontSize:42,color:'#fff'}}>♕</Text></View><View style={{padding:16}}><View style={styles.rowBetween}><Text style={styles.salonName}>{s.name}</Text><Text style={styles.rating}>★ {s.rating}</Text></View><Text style={styles.muted}>{s.area}</Text><Text style={styles.body}>{s.desc}</Text><Text style={styles.link}>Salon haqida →</Text></View></Pressable>)}</ScrollView>;
  const SalonDetail=()=> <ScrollView contentContainerStyle={styles.pad}><Pressable onPress={()=>go('salons')}><Text style={styles.link}>‹ Salonlarga qaytish</Text></Pressable><View style={[styles.salonBanner,{height:180,marginTop:16}]}><Text style={styles.salonBannerText}>AMORIA PARTNER</Text><Text style={{fontSize:54,color:'#fff'}}>♕</Text></View><Text style={styles.pageTitle}>{salon.name}</Text><Text style={styles.muted}>{salon.area} · ★ {salon.rating}</Text><Text style={styles.body}>{salon.desc}</Text><Text style={styles.sectionTitle}>Xizmatlar</Text><View style={styles.infoRow}><Text style={styles.infoLabel}>Ish vaqti</Text><Text style={styles.infoValue}>10:00 – 19:00</Text></View><View style={styles.infoRow}><Text style={styles.infoLabel}>Uchrashuv</Text><Text style={styles.infoValue}>Oldindan bron orqali</Text></View><Btn title="Uchrashuvni bron qilish" onPress={()=>{setSelected(null);setModal('booking')}}/><Text style={styles.note}>Salon ma’lumotlari hozircha namuna. Haqiqiy hamkor salonlar admin tasdig‘idan so‘ng joylanadi.</Text></ScrollView>;
  const Profile=()=> <ScrollView contentContainerStyle={styles.pad}><Text style={styles.eyebrow}>MY AMORIA</Text><Text style={styles.pageTitle}>Shaxsiy kabinet.</Text><View style={styles.profileCard}><View style={styles.avatar}><Text style={{fontSize:28,color:C.rose}}>♙</Text></View><View style={{flex:1}}><Text style={styles.salonName}>{signed?name:'Mehmon foydalanuvchi'}</Text><Text style={styles.muted}>{signed?phone:'AMORIA olamiga xush kelibsiz'}</Text></View></View>{!signed?<Btn title="Kirish / Ro‘yxatdan o‘tish" onPress={()=>setModal('auth')}/>:<Btn title="Chiqish" secondary onPress={async()=>{
  const {error}=await supabase.auth.signOut();
  if(error){notify(error.message);return;}
  setSigned(false);
  setName('');
  setPhone('');
  setEmail('');
  setPassword('');
  notify('Hisobdan chiqdingiz');
}}/>}<View style={styles.menuCard}><Pressable style={styles.menuRow} onPress={()=>go('favorites')}><Text style={styles.menuIcon}>♡</Text><Text style={styles.menuText}>Sevimli ko‘ylaklar</Text><Text style={styles.menuArrow}>›</Text></Pressable><Pressable style={styles.menuRow} onPress={()=>go('bookings')}><Text style={styles.menuIcon}>▣</Text><Text style={styles.menuText}>Bronlarim va buyurtmalar</Text><Text style={styles.menuArrow}>›</Text></Pressable><Pressable style={styles.menuRow} onPress={()=>setModal('auth')}><Text style={styles.menuIcon}>♙</Text><Text style={styles.menuText}>Salon egasi kabineti</Text><Text style={styles.menuArrow}>›</Text></Pressable><Pressable style={styles.menuRow} onPress={()=>go('admin')}><Text style={styles.menuIcon}>⚙</Text><Text style={styles.menuText}>Administrator</Text><Text style={styles.menuArrow}>›</Text></Pressable></View><Text style={styles.note}>AMORIA · Sizning eng go‘zal kuningiz uchun.</Text></ScrollView>;
  const Favorites=()=> <ScrollView contentContainerStyle={styles.pad}><Text style={styles.eyebrow}>SAVED FOR YOU</Text><Text style={styles.pageTitle}>Sevimlilar.</Text><View style={styles.grid}>{dresses.filter(d=>favorites.includes(d.id)).map(d=><View key={d.id} style={{width:(W-16)/3}}><DressCard d={d}/></View>)}</View>{favorites.length===0&&<Text style={styles.empty}>Hali sevimlilarga ko‘ylak qo‘shmagansiz.</Text>}</ScrollView>;
  const Bookings=()=> <ScrollView contentContainerStyle={styles.pad}><Text style={styles.eyebrow}>YOUR APPOINTMENTS</Text><Text style={styles.pageTitle}>Bronlarim.</Text>{bookings.map(b=><View key={b.id} style={styles.bookingCard}><Text style={styles.salonName}>{b.dress}</Text><Text style={styles.muted}>{b.salon}</Text><Text style={styles.body}>{b.date} · {b.type}</Text><Pill active>{b.status}</Pill></View>)}{bookings.length===0&&<Text style={styles.empty}>Hozircha bronlaringiz yo‘q. O‘zingizga yoqqan libosni tanlang.</Text>}</ScrollView>;
  const [ownerTab,setOwnerTab]=useState('overview');
  const [newDressName,setNewDressName]=useState('');
  const [newDressPrice,setNewDressPrice]=useState('');
  const Owner=()=> <ScrollView contentContainerStyle={styles.pad}><Text style={styles.eyebrow}>PARTNER STUDIO</Text><Text style={styles.pageTitle}>Salon kabineti.</Text><Text style={styles.body}>Salon faoliyatingizni bir joydan boshqaring.</Text><View style={styles.statsRow}><View style={styles.statBox}><Text style={styles.statNumber}>04</Text><Text style={styles.muted}>Ko‘ylaklar</Text></View><View style={styles.statBox}><Text style={styles.statNumber}>02</Text><Text style={styles.muted}>Yangi so‘rovlar</Text></View><View style={styles.statBox}><Text style={styles.statNumber}>4.9</Text><Text style={styles.muted}>Reyting</Text></View></View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,marginVertical:18}}>{[['overview','Umumiy'],['dresses','Ko‘ylaklar'],['requests','Bronlar']].map(([k,v])=><Pill key={k} active={ownerTab===k} onPress={()=>setOwnerTab(k)}>{v}</Pill>)}</ScrollView>{ownerTab==='overview'?<View style={styles.tryNotice}><Text style={styles.tryNoticeTitle}>Hamkorlikka xush kelibsiz</Text><Text style={styles.body}>Salon ma’lumotlari va ko‘ylaklaringiz admin tekshiruvidan so‘ng mijozlarga ko‘rsatiladi. Haqiqiy boshqaruv ma’lumotlar bazasi ulangach ishlaydi.</Text><Btn title="Ko‘ylak qo‘shish" onPress={()=>setOwnerTab('dresses')}/></View>:ownerTab==='dresses'?<View style={styles.tryNotice}><Text style={styles.tryNoticeTitle}>Yangi ko‘ylak</Text><TextInput value={newDressName} onChangeText={setNewDressName} placeholder="Ko‘ylak nomi" style={styles.input}/><TextInput value={newDressPrice} onChangeText={setNewDressPrice} placeholder="Narxi (so‘m)" keyboardType="numeric" style={[styles.input,{marginTop:10}]}/><Btn title="Saqlash" onPress={()=>{if(newDressName.trim().length<2||!newDressPrice.trim()){notify('Ko‘ylak nomi va narxini kiriting');return;}notify('Forma tayyorlandi — serverga ulash kerak');setNewDressName('');setNewDressPrice('');}}/><Text style={styles.note}>Hozircha bu forma namuna. Ko‘ylak serverga yuborilmaydi.</Text></View>:<View style={styles.bookingCard}><Text style={styles.salonName}>Yangi bron so‘rovlari</Text><Text style={styles.body}>Hozircha yangi so‘rov yo‘q. Supabase ulangach mijoz bronlari shu yerda ko‘rinadi.</Text></View>}</ScrollView>;
  const Admin=()=> <ScrollView contentContainerStyle={styles.pad}><Text style={styles.eyebrow}>AMORIA CONTROL</Text><Text style={styles.pageTitle}>Administrator.</Text><Text style={styles.body}>Platforma holati va hamkor salonlar nazorati.</Text><View style={styles.statsRow}><View style={styles.statBox}><Text style={styles.statNumber}>03</Text><Text style={styles.muted}>Salonlar</Text></View><View style={styles.statBox}><Text style={styles.statNumber}>04</Text><Text style={styles.muted}>Ko‘ylaklar</Text></View><View style={styles.statBox}><Text style={styles.statNumber}>{bookings.length.toString().padStart(2,'0')}</Text><Text style={styles.muted}>Bronlar</Text></View></View><View style={styles.tryNotice}><Text style={styles.tryNoticeTitle}>Moderatsiya</Text><Text style={styles.body}>Haqiqiy salonlarni tasdiqlash, foydalanuvchilarni boshqarish va to‘lovlarni tekshirish uchun admin autentifikatsiyasi hamda server ruxsatlari kerak.</Text><Btn title="Salonlarni ko‘rish" onPress={()=>go('salons')}/></View><Text style={styles.note}>Bu administrator interfeysining boshlang‘ich ko‘rinishi. Hozircha demo ma’lumotlar bilan ishlaydi.</Text></ScrollView>;

  let content:any;
  if(page==='home')content=Home();
  else if(page==='catalog')content=Catalog();
  else if(page==='tryon')content=TryOn();
  else if(page==='salons')content=Salons();
  else if(page==='salonDetail')content=SalonDetail();
  else if(page==='profile')content=Profile();
  else if(page==='favorites')content=Favorites();
  else if(page==='bookings')content=Bookings();
  else if(page==='owner')content=Owner();
  else if(page==='admin')content=Admin();
  else content=Home();

  return <SafeAreaView style={styles.safe}><StatusBar barStyle="dark-content"/><Header/><Animated.View style={{flex:1,opacity:fade}}>{content}</Animated.View>
    {!['salonDetail','owner','admin'].includes(page)&&<View style={styles.tabBar}>{tabs.map(t=><Pressable key={t.id} onPress={()=>go(t.id)} style={styles.tab}><Text style={[styles.tabIcon,page===t.id&&styles.tabActive]}>{t.icon}</Text><Text style={[styles.tabLabel,page===t.id&&styles.tabActive]}>{t.label}</Text>{page===t.id&&<View style={styles.tabIndicator}/>}</Pressable>)}</View>}
    {!!toast&&<View style={styles.toast}><Text style={styles.toastText}>{toast}</Text></View>}
    {detail}
    <Modal visible={modal==='booking'} transparent animationType="slide" onRequestClose={()=>setModal(null)}><View style={styles.modalShade}><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={styles.formSheet}><View style={styles.rowBetween}><Text style={styles.sheetTitle}>Bron so‘rovi</Text><Pressable onPress={()=>setModal(null)}><Text style={styles.closeText}>×</Text></Pressable></View><Text style={styles.muted}>{selected?.name||salon.name}</Text><Text style={styles.fieldLabel}>Xizmat turi</Text><View style={styles.choiceRow}><Pill active={orderType==='Ijaraga olish'} onPress={()=>setOrderType('Ijaraga olish')}>Ijara</Pill><Pill active={orderType==='Sotib olish'} onPress={()=>setOrderType('Sotib olish')}>Sotib olish</Pill></View><Text style={styles.fieldLabel}>Qulay sana</Text><TextInput value={bookingDate} onChangeText={setBookingDate} placeholder="Masalan: 20.06.2027" style={styles.input}/><Text style={styles.fieldLabel}>To‘lov usuli</Text><View style={styles.choiceRow}><Pill active={payType==='Salonda to‘lash'} onPress={()=>setPayType('Salonda to‘lash')}>Salonda</Pill><Pill active={payType==='Onlayn to‘lov'} onPress={()=>setPayType('Onlayn to‘lov')}>Onlayn</Pill></View><Text style={styles.note}>Buyurtma hozircha qurilmada demo tarzida saqlanadi. Haqiqiy bron va to‘lov uchun backend integratsiyasi zarur.</Text><Btn title="Bron so‘rovini yuborish" onPress={createBooking}/></KeyboardAvoidingView></View></Modal>
    <Modal visible={modal==='auth'} transparent animationType="slide" onRequestClose={()=>setModal(null)}>
      <View style={styles.modalShade}>
        <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={styles.formSheet}>
          <View style={styles.rowBetween}>
            <Text style={styles.sheetTitle}>{authMode==='signup'?'AMORIA hisobini yaratish':'AMORIA hisobingizga kirish'}</Text>
            <Pressable onPress={()=>setModal(null)}><Text style={styles.closeText}>×</Text></Pressable>
          </View>

          <View style={styles.choiceRow}>
            <Pill active={authMode==='signup'} onPress={()=>setAuthMode('signup')}>Ro‘yxatdan o‘tish</Pill>
            <Pill active={authMode==='signin'} onPress={()=>setAuthMode('signin')}>Kirish</Pill>
          </View>

          {authMode==='signup' && <>
            <Text style={styles.fieldLabel}>Ismingiz</Text>
            <TextInput value={name} onChangeText={setName} placeholder="Ism familiya" style={styles.input}/>

            <Text style={styles.fieldLabel}>Telefon raqamingiz</Text>
            <TextInput value={phone} onChangeText={setPhone} placeholder="+998 90 123 45 67" keyboardType="phone-pad" style={styles.input}/>

            <Text style={styles.fieldLabel}>Foydalanish turi</Text>
            <View style={styles.choiceRow}>
              <Pill active={role==='kelin'} onPress={()=>setRole('kelin')}>Kelin</Pill>
              <Pill active={role==='salon'} onPress={()=>setRole('salon')}>Salon hamkori</Pill>
            </View>
          </>}

          <Text style={styles.fieldLabel}>Email manzilingiz</Text>
          <TextInput value={email} onChangeText={setEmail} placeholder="example@gmail.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={styles.input}/>

          <Text style={styles.fieldLabel}>Parol (kamida 8 belgi)</Text>
          <TextInput value={password} onChangeText={setPassword} placeholder="Parolingiz" secureTextEntry autoCapitalize="none" style={styles.input}/>

          <Text style={styles.note}>
            {authMode==='signup'
              ? 'Ro‘yxatdan o‘tgach email tasdiqlash talab qilinishi mumkin. Salon hamkorligi admin tomonidan tasdiqlanadi.'
              : 'Hisobingizga kirish uchun email va parolingizni kiriting.'}
          </Text>

          <Btn title={authBusy?'Kuting...':authMode==='signup'?'Hisob yaratish':'Kirish'} onPress={saveUser}/>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  </SafeAreaView>;
}

const styles=StyleSheet.create({
 safe:{flex:1,backgroundColor:C.bg},header:{height:66,paddingHorizontal:21,flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:C.bg},brand:{fontSize:25,letterSpacing:6,color:C.ink,fontWeight:'300'},brandDot:{color:C.rose},brandSub:{fontSize:7,letterSpacing:2.5,color:C.muted,marginTop:2},headerIcon:{width:42,height:42,borderRadius:22,backgroundColor:C.paper,alignItems:'center',justifyContent:'center'},dot:{position:'absolute',right:8,top:8,width:6,height:6,borderRadius:4,backgroundColor:C.rose},
 hero:{marginHorizontal:14,marginTop:5,height:420,borderRadius:24,overflow:'hidden',backgroundColor:C.dark},heroBg:{flex:1,justifyContent:'flex-end'},heroImage:{resizeMode:'cover'},heroOverlay:{...StyleSheet.absoluteFill,backgroundColor:'rgba(35,25,23,.22)'},heroCopy:{padding:25,paddingBottom:30},heroKicker:{color:'#F4DDD3',fontSize:9,letterSpacing:3,marginBottom:17},heroTitle:{fontSize:34,lineHeight:41,color:'#FFF9F3',fontWeight:'300',letterSpacing:-1},heroText:{color:'#F6EAE4',fontSize:13,lineHeight:20,marginTop:13,marginBottom:8},
 pad:{paddingHorizontal:20,paddingTop:24,paddingBottom:32},welcome:{paddingVertical:18,marginBottom:22},eyebrow:{fontSize:9,letterSpacing:2.7,color:C.gold,fontWeight:'700',marginBottom:10},welcomeTitle:{fontSize:27,lineHeight:34,color:C.ink,fontWeight:'300'},body:{fontSize:13,lineHeight:21,color:C.muted,marginTop:9},sectionHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:15,marginBottom:15},sectionTitle:{fontSize:22,color:C.ink,fontWeight:'300'},link:{color:C.rose,fontSize:12,fontWeight:'600',marginTop:10},
 dressCard:{backgroundColor:C.paper,borderRadius:14,overflow:'hidden',marginBottom:14},imageWrap:{position:'relative'},dressImg:{width:'100%',height:165,resizeMode:'cover'},tag:{position:'absolute',top:6,left:4,backgroundColor:'rgba(250,247,242,.92)',paddingHorizontal:9,paddingVertical:6},tagText:{fontSize:6,letterSpacing:1.2,color:C.roseDark},heart:{position:'absolute',right:4,top:4,width:26,height:26,borderRadius:18,backgroundColor:'rgba(255,255,255,.9)',alignItems:'center',justifyContent:'center'},dressMeta:{padding:7},dressName:{fontSize:11,color:C.ink},muted:{fontSize:10,color:C.muted,marginTop:4},price:{fontSize:10,color:C.roseDark,marginTop:9,fontWeight:'600'},rentPrice:{fontSize:10,color:C.muted,marginTop:4},grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'},searchBox:{borderRadius:24,height:48,backgroundColor:C.paper,borderWidth:1,borderColor:C.line,marginVertical:20,paddingHorizontal:14,flexDirection:'row',alignItems:'center',gap:10},searchInput:{flex:1,fontSize:12,color:C.ink},pill:{borderWidth:1,borderColor:C.line,paddingHorizontal:14,paddingVertical:9,borderRadius:30,backgroundColor:C.paper},pillActive:{backgroundColor:C.roseDark,borderColor:C.roseDark},pillText:{fontSize:10,color:C.muted},pillTextActive:{color:'#fff'},pageTitle:{fontSize:34,color:C.ink,fontWeight:'300',letterSpacing:-.7},empty:{textAlign:'center',color:C.muted,fontSize:13,paddingVertical:45,lineHeight:22},
 btn:{backgroundColor:C.roseDark,paddingHorizontal:18,paddingVertical:15,alignItems:'center',justifyContent:'center',marginTop:14,borderRadius:24},btnText:{color:'#fff',fontSize:13,letterSpacing:.5,fontWeight:'600'},btnSecondary:{backgroundColor:C.blush},btnSecondaryText:{color:C.roseDark},btnSmall:{paddingVertical:10},
 aiFeature:{borderRadius:22,backgroundColor:C.blush2,padding:22,marginTop:26,marginBottom:25,flexDirection:'row',alignItems:'center'},aiFeatureTitle:{fontSize:23,lineHeight:29,color:C.ink,fontWeight:'300',maxWidth:240},sparkle:{fontSize:68,color:C.gold,marginLeft:10},
 salonCard:{backgroundColor:C.paper,padding:13,flexDirection:'row',alignItems:'center',marginBottom:9,gap:12},salonMark:{width:48,height:48,backgroundColor:C.blush2,alignItems:'center',justifyContent:'center'},salonName:{fontSize:14,color:C.ink},rating:{fontSize:11,color:C.gold},salonLarge:{borderRadius:20,overflow:'hidden',backgroundColor:C.paper,marginTop:17},salonBanner:{height:130,backgroundColor:C.roseDark,alignItems:'center',justifyContent:'center',gap:8},salonBannerText:{fontSize:9,color:'#F7E9E0',letterSpacing:3},rowBetween:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},profileCard:{borderRadius:20,backgroundColor:C.paper,padding:17,flexDirection:'row',alignItems:'center',gap:14,marginVertical:20},avatar:{width:55,height:55,borderRadius:28,backgroundColor:C.blush,alignItems:'center',justifyContent:'center'},menuCard:{borderRadius:20,backgroundColor:C.paper,marginTop:18},menuRow:{height:57,paddingHorizontal:16,flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderBottomColor:C.line},menuIcon:{fontSize:19,color:C.rose,width:35},menuText:{fontSize:13,color:C.ink,flex:1},menuArrow:{fontSize:22,color:C.muted},note:{fontSize:10,lineHeight:17,color:C.muted,marginTop:15},tabBar:{borderTopLeftRadius:24,borderTopRightRadius:24,height:72,backgroundColor:C.paper,borderTopWidth:1,borderTopColor:C.line,flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingBottom:4},tab:{flex:1,alignItems:'center',justifyContent:'center',height:'100%'},tabIcon:{fontSize:20,color:'#B5A7A0'},tabLabel:{fontSize:8,color:'#A99A92',marginTop:4},tabActive:{color:C.roseDark,fontWeight:'700'},tabIndicator:{position:'absolute',top:0,width:18,height:2,backgroundColor:C.roseDark},toast:{position:'absolute',bottom:78,alignSelf:'center',backgroundColor:C.dark,paddingHorizontal:20,paddingVertical:12,borderRadius:24},toastText:{color:'#fff',fontSize:11},
 statsRow:{flexDirection:'row',gap:8,marginTop:18},statBox:{flex:1,backgroundColor:C.paper,padding:14,minHeight:76,justifyContent:'center'},statNumber:{fontSize:25,color:C.roseDark,fontWeight:'300',marginBottom:3},tryCard:{borderRadius:22,backgroundColor:C.paper,padding:16,marginTop:20},tryLabel:{fontSize:9,color:C.gold,letterSpacing:2,fontWeight:'700',marginBottom:13,marginTop:8},tryOptions:{flexDirection:'row',gap:10,marginBottom:23},tryOption:{flex:1,minHeight:135,borderWidth:1,borderColor:C.line,backgroundColor:C.bg,alignItems:'center',justifyContent:'center',padding:10},tryOptionActive:{borderColor:C.rose},tryIcon:{fontSize:32,color:C.rose,marginBottom:8},tryOptionTitle:{fontSize:12,color:C.ink,marginBottom:4},tryPhoto:{width:'100%',height:135,resizeMode:'cover'},tryNotice:{backgroundColor:C.blush2,padding:15,marginTop:20},tryNoticeTitle:{fontSize:16,color:C.ink},miniDress:{width:94,borderWidth:1,borderColor:C.line,padding:5,backgroundColor:C.bg},miniDressActive:{borderColor:C.rose,borderWidth:2},miniImage:{width:'100%',height:105,resizeMode:'cover'},miniName:{fontSize:9,color:C.ink,marginTop:6},bookingCard:{backgroundColor:C.paper,padding:17,marginTop:12},infoRow:{flexDirection:'row',justifyContent:'space-between',paddingVertical:14,borderBottomWidth:1,borderBottomColor:C.line},infoLabel:{fontSize:12,color:C.muted},infoValue:{fontSize:12,color:C.ink},modalShade:{flex:1,backgroundColor:'rgba(35,25,23,.48)',justifyContent:'flex-end'},detailSheet:{height:'92%',backgroundColor:C.bg,borderTopLeftRadius:18,borderTopRightRadius:18,overflow:'hidden'},detailImage:{width:'100%',height:420,resizeMode:'cover'},close:{position:'absolute',right:16,top:12,zIndex:3,width:36,height:36,borderRadius:18,backgroundColor:'rgba(255,255,255,.94)',alignItems:'center',justifyContent:'center'},closeText:{fontSize:27,color:C.ink,lineHeight:30},detailTitle:{fontSize:32,color:C.ink,fontWeight:'300',marginBottom:4},priceLarge:{fontSize:18,color:C.roseDark,marginTop:17},choiceRow:{flexDirection:'row',gap:9,marginTop:13,flexWrap:'wrap'},formSheet:{backgroundColor:C.bg,padding:22,paddingBottom:34,borderTopLeftRadius:18,borderTopRightRadius:18},sheetTitle:{fontSize:22,color:C.ink,fontWeight:'300'},fieldLabel:{fontSize:11,color:C.muted,marginTop:17,marginBottom:7},input:{borderRadius:14,backgroundColor:C.paper,borderWidth:1,borderColor:C.line,paddingHorizontal:13,paddingVertical:13,fontSize:13,color:C.ink},salonDetail:{flex:1},toastTextDummy:{color:C.ink}
});



