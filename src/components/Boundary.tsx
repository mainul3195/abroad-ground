"use client";
import { Component, type ReactNode } from "react";

/** Shows the fallback if a 3D scene fails, for example when the graphics driver refuses it. */
export class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError = () => ({ broken: true });
  render() {
    return this.state.broken ? this.props.fallback : this.props.children;
  }
}
