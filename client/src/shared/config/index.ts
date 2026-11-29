export interface Config {
  mapbox: {
    accessToken?: string;
    mapStyle?: string;
    testMode?: boolean;
  };
}

export const loadConfig = (): Config => {
  return {
    mapbox: {
      accessToken: process.env.NEXT_PUBLIC_MAPBOX_TOKEN?.trim(),
      mapStyle: process.env.NEXT_PUBLIC_MAPBOX_STYLE,
      testMode: process.env.NEXT_PUBLIC_MAPBOX_TEST_MODE === "true",
    },
  };
};
