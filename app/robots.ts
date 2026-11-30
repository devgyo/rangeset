import type {MetadataRoute} from "next";
import {robotsRules} from "@/lib/robots-policy";

export default function robots(): MetadataRoute.Robots {
  return robotsRules();
}
