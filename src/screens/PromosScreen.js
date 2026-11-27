import React, { useCallback, useEffect, useState } from "react";
import { BackHandler, Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import AppModal from "../components/AppModal";
import { FeatureButton } from "../components/FeatureScreen";
import PromoLocations from "../components/PromoLocations";
import { discount, foodCategories, foodPromos, money } from "../data/foodPromos";
import { COLORS } from "../theme/colors";

const allCategories = { id: "all", label: "Todas", icon: "grid-outline" };
const categories = [allCategories, ...foodCategories];
const normalize = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function PromosScreen({ onBack, selected, onSelect }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [guide, setGuide] = useState(false);
  const search = normalize(query.trim());
  const visible = foodPromos.filter((promo) => {
    const categoryLabel = foodCategories.find((item) => item.id === promo.category).label;
    const matchesCategory = category === "all" || promo.category === category;
    return matchesCategory && normalize(`${promo.title} ${promo.merchant} ${promo.description} ${categoryLabel}`).includes(search);
  });
  const back = useCallback(() => {
    if (selected) onSelect(null);
    else onBack();
  }, [onBack, onSelect, selected]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      back();
      return true;
    });
    return () => subscription.remove();
  }, [back]);

  const closeGuide = () => setGuide(false);

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={back} style={styles.back}>
          <Feather name="arrow-left" size={22} color={COLORS.textPrimary} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.headerTitle}>{selected ? "Detalle de la promo" : "Promos Al Toque"}</Text>
        <View style={styles.headerIcon}><Feather name="tag" size={19} color="#924600" /></View>
      </View>
      <ScrollView key={selected?.id || "catalog"} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {selected ? (
          <>
            <View style={styles.detailHero}>
              <Image source={selected.image} style={styles.fillImage} />
              <View style={styles.detailDiscount}><Discount promo={selected} /></View>
            </View>
            <View style={styles.summary}>
              <View style={styles.merchant}>
                <Feather name="shopping-bag" size={16} color="#924600" />
                <Text style={styles.merchantText}>{selected.merchant}</Text>
              </View>
              <Text accessibilityRole="header" style={styles.headline}>{selected.title}</Text>
              <Prices promo={selected} detail />
              <Text style={styles.savings}>Ahorras {money(selected.regularPrice - selected.price)}</Text>
              <Text style={styles.body}>{selected.description}</Text>
              <View style={styles.terms}>
                <Feather name="info" size={18} color="#924600" />
                <Text style={styles.termsText}>Oferta ilustrativa. Los precios y locales son de demostración.</Text>
              </View>
            </View>
            <PromoLocations locations={selected.locations} />
          </>
        ) : (
          <>
            <View style={styles.intro}>
              <Text accessibilityRole="header" style={styles.headline}>Comida rápida</Text>
              <Text style={styles.body}>Encuentra promos y consulta sus locales en el mapa.</Text>
              <View style={styles.search}>
                <Feather name="search" size={20} color="#924600" />
                <TextInput
                  accessibilityLabel="Buscar promociones"
                  style={styles.input} placeholder="Busca una promo o un comercio" placeholderTextColor={COLORS.textSecondary}
                  value={query} onChangeText={setQuery} returnKeyType="search"
                />
                {!!query && (
                  <Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda" onPress={() => setQuery("")} hitSlop={8}>
                    <Feather name="x" size={19} color={COLORS.textPrimary} />
                  </Pressable>
                )}
              </View>
            </View>
            <View style={styles.categories}>
              {categories.map((item) => {
                const active = category === item.id;
                return (
                  <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: active }}
                    onPress={() => setCategory(item.id)} style={[styles.category, active && styles.categoryActive]}
                  >
                    <Ionicons name={item.icon} size={18} color={COLORS.textPrimary} />
                    <Text style={styles.categoryText}>{item.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            {!search && category === "all" && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.featuredScroll} contentContainerStyle={styles.featuredRow}>
                {foodPromos.map((promo) => (
                  <Pressable key={promo.id} accessibilityRole="button" accessibilityLabel={`${promo.title}, ${money(promo.price)}`}
                    onPress={() => onSelect(promo)} style={styles.featured}
                  >
                    <Image source={promo.image} style={styles.featuredImage} />
                    <View style={styles.featuredDiscount}><Discount promo={promo} /></View>
                    <View style={styles.featuredCopy}>
                      <View style={styles.featuredText}>
                        <Text numberOfLines={1} style={styles.featuredTitle}>{promo.title}</Text>
                        <Text style={styles.featuredPrice}>{money(promo.price)}</Text>
                      </View>
                      <Feather name="arrow-up-right" size={22} color={COLORS.white} />
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            )}
            <View style={styles.offersHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>{search ? "Resultados" : "Ofertas en local"}</Text>
              <Text style={styles.demoLabel}>Catálogo de muestra</Text>
            </View>
            {visible.length === 0 && <Text style={styles.body}>No encontramos promos para esta búsqueda.</Text>}
            {visible.map((promo) => <PromoRow key={promo.id} promo={promo} onPress={() => onSelect(promo)} />)}
          </>
        )}
      </ScrollView>
      {selected && (
        <View style={styles.footer}>
          <View style={styles.footerContent}>
            <FeatureButton icon="info" label="¿Cómo uso mi promo?" onPress={() => setGuide(true)} />
          </View>
        </View>
      )}
      {guide && (
        <AppModal
          visible icon="shopping-bag" title="Cómo usar la promo" onPrimary={closeGuide} onClose={closeGuide}
          message="Busca un local en el mapa y selecciónalo en la lista para abrir las indicaciones. En una promo activa, muestra la oferta al comercio antes de pagar."
        >
          <Text style={styles.guideNote}>Esta es una demostración de Al Toque.</Text>
        </AppModal>
      )}
    </SafeAreaView>
  );
}

function Discount({ promo }) {
  return <Text style={styles.discount}>−{discount(promo)}%</Text>;
}

function Prices({ promo, detail }) {
  return (
    <View style={styles.prices}>
      <Text style={[styles.price, detail && styles.detailPrice]}>{money(promo.price)}</Text>
      <Text style={styles.regularPrice}>{money(promo.regularPrice)}</Text>
    </View>
  );
}

function PromoRow({ promo, onPress }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.offer}>
      <View style={styles.offerPhoto}>
        <Image source={promo.image} style={styles.fillImage} />
      </View>
      <View style={styles.offerCopy}>
        <Text style={styles.merchantText}>{promo.merchant}</Text>
        <Text style={styles.offerTitle}>{promo.title}</Text>
        <Prices promo={promo} />
        <View style={styles.offerEnd}>
          <Feather name="map-pin" size={15} color="#924600" />
          <Text style={styles.localLabel}>Ver locales</Text>
          <Feather name="chevron-right" size={17} color="#924600" />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { backgroundColor: COLORS.white, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: COLORS.border },
  back: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.primaryLight, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, color: COLORS.textPrimary, fontSize: 20, fontWeight: "800" },
  headerIcon: { width: 32, alignItems: "center" },
  content: { alignSelf: "center", width: "100%", maxWidth: 560, padding: 17, paddingBottom: 24, gap: 16 },
  intro: { backgroundColor: COLORS.primaryLight, borderRadius: 22, padding: 16, gap: 9 },
  headline: { color: COLORS.textPrimary, fontSize: 30, fontWeight: "800", letterSpacing: -0.65 },
  body: { color: COLORS.textSecondary, fontSize: 15, lineHeight: 22 },
  search: { marginTop: 5, minHeight: 49, paddingHorizontal: 12, gap: 10, backgroundColor: COLORS.white, borderRadius: 14, flexDirection: "row", alignItems: "center" },
  input: { flex: 1, color: COLORS.textPrimary, fontSize: 14, minHeight: 46, paddingVertical: 8 },
  categories: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  category: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 42, paddingHorizontal: 11, borderRadius: 15, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  categoryActive: { backgroundColor: "#FFE4C9", borderColor: "#FFB678" },
  categoryText: { color: COLORS.textPrimary, fontSize: 13, fontWeight: "700" },
  featuredScroll: { flexGrow: 0, flexShrink: 0, height: 202 },
  featuredRow: { gap: 10 },
  featured: { width: 242, borderRadius: 19, overflow: "hidden", backgroundColor: "#432613" },
  featuredImage: { width: "100%", height: 130 },
  featuredDiscount: { position: "absolute", top: 10, left: 10 },
  featuredCopy: { padding: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  featuredText: { flex: 1, gap: 3 },
  featuredTitle: { color: COLORS.white, fontWeight: "800", fontSize: 15 },
  featuredPrice: { color: "#FFD5AD", fontSize: 14, fontWeight: "700" },
  offersHeader: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 7 },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 21, fontWeight: "800" },
  demoLabel: { color: COLORS.textSecondary, fontSize: 12 },
  offer: { flexDirection: "row", borderRadius: 18, overflow: "hidden", borderColor: COLORS.border, borderWidth: 1, backgroundColor: COLORS.white },
  offerPhoto: { width: "33%", backgroundColor: COLORS.primaryLight },
  fillImage: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  offerCopy: { flex: 1, padding: 12, gap: 4 },
  offerTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: "800" },
  offerEnd: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 },
  localLabel: { color: "#924600", fontSize: 13, fontWeight: "700" },
  merchant: { flexDirection: "row", alignItems: "center", gap: 6 },
  merchantText: { color: "#924600", fontSize: 13, fontWeight: "700" },
  prices: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 8 },
  price: { color: COLORS.textPrimary, fontSize: 19, fontWeight: "800" },
  detailPrice: { fontSize: 36, letterSpacing: -0.8 },
  regularPrice: { color: COLORS.textSecondary, fontSize: 14, textDecorationLine: "line-through" },
  discount: { alignSelf: "flex-start", backgroundColor: "#FFB466", color: "#39210F", fontWeight: "800", fontSize: 14, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, overflow: "hidden" },
  detailHero: { width: "100%", aspectRatio: 1.65, borderRadius: 22, backgroundColor: COLORS.primaryLight, overflow: "hidden" },
  detailDiscount: { position: "absolute", top: 14, left: 14 },
  summary: { gap: 8 },
  savings: { color: "#924600", fontSize: 15, fontWeight: "700" },
  terms: { backgroundColor: COLORS.primaryLight, borderRadius: 12, padding: 12, flexDirection: "row", gap: 9, alignItems: "center" },
  termsText: { flex: 1, color: COLORS.textPrimary, fontSize: 13, lineHeight: 19 },
  footer: { backgroundColor: COLORS.white, borderTopWidth: StyleSheet.hairlineWidth, borderColor: COLORS.border },
  footerContent: { width: "100%", maxWidth: 560, alignSelf: "center", paddingHorizontal: 17, paddingVertical: 10 },
  guideNote: { color: COLORS.textPrimary, fontSize: 13, lineHeight: 20, textAlign: "center" },
});
