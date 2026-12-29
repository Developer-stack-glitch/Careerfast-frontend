'use client';
import { configureStore } from "@reduxjs/toolkit";
import { loginStatusReducer } from "./Slice";

export const store = configureStore({
  devTools: process.env.NODE_ENV !== "production",
  reducer: {
    loginstatus: loginStatusReducer,
  },
});

