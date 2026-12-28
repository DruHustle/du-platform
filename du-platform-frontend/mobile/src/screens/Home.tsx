import React from "react";
import { Image, ImageBackground, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { ButtonPair } from "../ButtonPair";
import { Shade } from "../Shade";
import { SwipeRail } from "../SwipeRail";
import { colors, fonts } from "../theme";
import { Tile } from "../Tile";
import { Action, Heading, Screen } from "../ui";

export function HomeScreen() {
  const navigation = useNavigation<any>();
  return (
    <Screen
      hero={(topBar) => (
        <ImageBackground
          source={require("../../assets/victoria-falls.webp")}
          resizeMode="cover"
          fadeDuration={0}
          style={[styles.hero, { paddingTop: topBar + 40 }]}
        >
          <Shade stops={[[0, 0.3], [0.5, 0.6], [1, 0.88]]} />
          <View style={styles.logoTile}>
            <Image
              source={require("../../assets/pictures/logo.webp")}
              fadeDuration={0}
              accessible={false}
              style={styles.logo}
            />
          </View>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.6} style={styles.title}>
            Plan your next trip home
          </Text>
          <Text style={styles.subtitle}>
            Look for flights to Zimbabwe and across Southern Africa, or find a
            place to stay near family.
          </Text>
          <View style={styles.actions}>
            <ButtonPair icons>
              <Action
                title="Search flights"
                icon="plane"
                onPress={() => navigation.navigate("Travel", { section: "flights" })}
              />
              <Action
                title="Find a stay"
                icon="stay"
                secondary
                onPress={() => navigation.navigate("Travel", { section: "stays" })}
              />
            </ButtonPair>
          </View>
        </ImageBackground>
      )}
    >
      <Heading>What else can we help you do?</Heading>
      <Tile
        image={require("../../assets/pictures/shop.webp")}
        icon="shop"
        title="Shop"
        text="Browse Zimbabwean food and crafts. Open a product to check availability and email alert options."
        action="Browse Zimbabwean products"
        onPress={() => navigation.navigate("Shop")}
      />
      <Tile
        image={require("../../assets/pictures/care.webp")}
        icon="care"
        title="Care"
        text="Find providers to ask about funeral costs in Zimbabwe or bringing a loved one home from abroad."
        action="Find funeral cover providers"
        onPress={() => navigation.navigate("Care")}
      />
      <View style={styles.more}>
        <Heading>More to explore</Heading>
        <SwipeRail label="More to explore">
          <Tile
            image={require("../../assets/pictures/onesa.webp")}
            icon="onesa"
            title="Onesa"
            text="Draft an itinerary or ask a question about a Zimbabwean product."
            action="Open Onesa"
            onPress={() => navigation.navigate("Assistant")}
          />
          <Tile
            image={require("../../assets/pictures/business-guides.webp")}
            icon="guides"
            title="Business guides"
            text="Research a project in Zimbabwe, check the costs and look up businesses."
            action="Read business guides"
            onPress={() =>
              navigation.navigate("External", {
                path: "/business-guides",
                title: "Business guides",
              })
            }
          />
        </SwipeRail>
      </View>
      <Action
        title="Search Diaspora Unlocked"
        icon="search"
        secondary
        onPress={() => navigation.navigate("Search")}
      />
      <Action
        title="Contact us"
        icon="mail"
        secondary
        onPress={() => navigation.navigate("Contact")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    minHeight: 480,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingHorizontal: 20,
    paddingBottom: 40,
    overflow: "hidden",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    borderBottomWidth: 1,
    borderColor: colors.edge,
    backgroundColor: colors.page,
  },
  logoTile: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    backgroundColor: "rgba(2,6,24,0.4)",
  },
  logo: { width: 52, height: 52 },
  title: {
    fontFamily: fonts.title,
    fontSize: 34,
    lineHeight: 42,
    letterSpacing: -0.7,
    color: "white",
    textAlign: "center",
    width: "100%",
    maxWidth: 520,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 25,
    color: "white",
    textAlign: "center",
    width: "100%",
    maxWidth: 520,
  },
  actions: { width: "100%", maxWidth: 440, paddingTop: 8 },
  more: { gap: 16, paddingTop: 12 },
});
