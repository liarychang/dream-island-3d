import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { FamilyState, SceneBlock } from '../types/game';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadTextFile(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  downloadBlob(new Blob([content], { type: mime }), filename);
}

export async function exportSceneToGLB(exportGroup: THREE.Object3D, filename = 'dream_island_3d.glb'): Promise<number> {
  const exporter = new GLTFExporter();
  return new Promise<number>((resolve, reject) => {
    exporter.parse(
      exportGroup,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          downloadBlob(blob, filename);
          resolve(result.byteLength);
        } else {
          const json = JSON.stringify(result, null, 2);
          const blob = new Blob([json], { type: 'application/json' });
          downloadBlob(blob, filename.replace(/\.glb$/, '.gltf'));
          resolve(blob.size);
        }
      },
      (err) => reject(err),
      { binary: true, onlyVisible: true }
    );
  });
}

export async function loadExternalGLB(file: File): Promise<THREE.Group> {
  const buffer = await file.arrayBuffer();
  const loader = new GLTFLoader();
  return new Promise<THREE.Group>((resolve, reject) => {
    loader.parse(
      buffer,
      '',
      (gltf) => {
        const wrapper = new THREE.Group();
        wrapper.name = `BlenderImport_${file.name.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
        const root = gltf.scene;

        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        box.getSize(size);

        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const targetScale = 2.2 / maxDim;
        root.scale.multiplyScalar(targetScale);

        const scaledBox = new THREE.Box3().setFromObject(root);
        const scaledCenter = new THREE.Vector3();
        scaledBox.getCenter(scaledCenter);
        root.position.x -= scaledCenter.x;
        root.position.z -= scaledCenter.z;
        root.position.y -= scaledBox.min.y;

        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });

        wrapper.add(root);
        resolve(wrapper);
      },
      (err) => reject(err)
    );
  });
}

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '');
  const r = (parseInt(clean.slice(0, 2), 16) / 255).toFixed(3);
  const g = (parseInt(clean.slice(2, 4), 16) / 255).toFixed(3);
  const b = (parseInt(clean.slice(4, 6), 16) / 255).toFixed(3);
  return `(${r}, ${g}, ${b}, 1.0)`;
}

export function generateBlenderPythonScript(state: FamilyState): string {
  const blockEntries = state.sceneBlocks
    .map((b) => {
      const bx = b.x.toFixed(3);
      const by = (-b.z).toFixed(3);
      const bz = b.y.toFixed(3);
      const rotZ = b.rotY.toFixed(3);
      const sc = b.scale.toFixed(3);
      return `    {"id": ${JSON.stringify(b.id)}, "type": ${JSON.stringify(b.blockType)}, "loc": (${bx}, ${by}, ${bz}), "rot_z": ${rotZ}, "scale": ${sc}, "color": ${hexToRgbTuple(b.colorHex)}, "label": ${JSON.stringify(b.label || b.blockType)}},`;
    })
    .join('\n');

  const charEntries = state.members
    .map((m, idx) => {
      const spread = state.members.length === 1 ? 0 : (idx - (state.members.length - 1) / 2) * 0.56;
      const radius = state.members.length > 4 ? 3.1 : 2.65;
      const x = (Math.sin(spread) * radius - 0.55).toFixed(3);
      const y = (-(Math.cos(spread) * radius + 0.95)).toFixed(3);
      return `    {"name": ${JSON.stringify(m.nickname)}, "archetype": ${JSON.stringify(m.archetype)}, "loc": (${x}, ${y}, 0.06), "color": ${hexToRgbTuple(m.avatarColor)}},`;
    })
    .join('\n');

  return `# ============================================================================
# 築夢島 · 家庭 3D 積分建模遊戲 — Blender 3.x / 4.x 原生重建腳本
# 家庭名稱：${state.name} | 目前積分：${state.totalPoints} 分 | 關卡：第 ${state.unlockedLevel} 關
# 使用方式：打開 Blender -> Scripting 分頁 -> 貼上此腳本 -> 點擊 Run Script (▶)
# ============================================================================

import bpy
import math

def clear_existing_dream_island():
    for col_name in ["01_Island_Base", "02_Level_Landmarks", "03_Family_Blocks", "04_Family_Characters"]:
        if col_name in bpy.data.collections:
            col = bpy.data.collections[col_name]
            for obj in list(col.objects):
                bpy.data.objects.remove(obj, do_unlink=True)
            bpy.data.collections.remove(col)

def ensure_collection(name):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col

def link_only(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)

def make_pbr_mat(name, rgba, roughness=0.58, metallic=0.06, emit_strength=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if emit_strength > 0.0 and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = rgba
            bsdf.inputs["Emission Strength"].default_value = emit_strength
    return mat

def build_island(col):
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=7.0, depth=0.75, location=(0, 0, -0.38))
    grass = bpy.context.active_object
    grass.name = "Island_GrassTop"
    grass.data.materials.append(make_pbr_mat("Mat_Grass", (0.40, 0.72, 0.35, 1.0), 0.78))
    link_only(grass, col)

    bpy.ops.mesh.primitive_cylinder_add(vertices=22, radius=6.2, depth=1.15, location=(0, 0, -1.3))
    soil = bpy.context.active_object
    soil.name = "Island_Soil"
    soil.data.materials.append(make_pbr_mat("Mat_Soil", (0.61, 0.42, 0.26, 1.0), 0.86))
    link_only(soil, col)

    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=5.4, radius2=0.1, depth=4.6, location=(0, 0, -4.15), rotation=(math.pi, 0, 0))
    rock = bpy.context.active_object
    rock.name = "Island_RockBase"
    rock.data.materials.append(make_pbr_mat("Mat_Rock", (0.48, 0.43, 0.39, 1.0), 0.92))
    link_only(rock, col)

    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=2.35, depth=0.08, location=(-0.55, -3.05, 0.04))
    plaza = bpy.context.active_object
    plaza.name = "Dance_Plaza"
    plaza.data.materials.append(make_pbr_mat("Mat_Plaza", (0.96, 0.90, 0.79, 1.0), 0.75))
    link_only(plaza, col)

def build_landmarks(col, level):
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.82, depth=1.1, location=(-4.3, 1.6, 0.55), rotation=(0, 0, 0.5))
    tent = bpy.context.active_object
    tent.name = "Level1_CampTent"
    tent.data.materials.append(make_pbr_mat("Mat_Amber", (0.96, 0.62, 0.04, 1.0)))
    link_only(tent, col)

    if level >= 2:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-2.6, 0.2, 0.8))
        walls = bpy.context.active_object
        walls.name = "Level2_CottageWalls"
        walls.scale = (2.1, 1.7, 1.35)
        walls.data.materials.append(make_pbr_mat("Mat_Cream", (1.0, 0.96, 0.89, 1.0)))
        link_only(walls, col)
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=1.78, depth=1.15, location=(-2.6, 0.2, 2.05), rotation=(0, 0, math.pi / 4))
        roof = bpy.context.active_object
        roof.name = "Level2_CottageRoof"
        roof.data.materials.append(make_pbr_mat("Mat_Terracotta", (0.88, 0.43, 0.33, 1.0)))
        link_only(roof, col)

    if level >= 3:
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.72, depth=2.45, location=(-0.7, 3.6, 1.22))
        wm = bpy.context.active_object
        wm.name = "Level3_WindmillTower"
        wm.data.materials.append(make_pbr_mat("Mat_Cream", (0.96, 0.90, 0.79, 1.0)))
        link_only(wm, col)

    if level >= 4:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.85, location=(4.9, -1.0, 4.65))
        balloon = bpy.context.active_object
        balloon.name = "Level4_HotAirBalloon"
        balloon.scale = (1.0, 1.0, 1.18)
        balloon.data.materials.append(make_pbr_mat("Mat_Coral", (0.98, 0.44, 0.52, 1.0)))
        link_only(balloon, col)

    if level >= 5:
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=1.22, depth=1.85, location=(2.5, 3.5, 0.92))
        obs = bpy.context.active_object
        obs.name = "Level5_Observatory"
        obs.data.materials.append(make_pbr_mat("Mat_Gold", (0.92, 0.70, 0.03, 1.0), 0.3, 0.55))
        link_only(obs, col)

    if level >= 6:
        bpy.ops.mesh.primitive_cube_add(size=2.1, location=(0.0, 1.4, 1.1))
        castle = bpy.context.active_object
        castle.name = "Level6_SkyCastleKeep"
        castle.data.materials.append(make_pbr_mat("Mat_CastleIvory", (1.0, 0.98, 0.92, 1.0)))
        link_only(castle, col)
        bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.72, depth=1.85, location=(0.0, 1.4, 3.65))
        spire = bpy.context.active_object
        spire.name = "Level6_SkyCastleSpire"
        spire.data.materials.append(make_pbr_mat("Mat_Sapphire", (0.15, 0.39, 0.92, 1.0), 0.4, 0.25))
        link_only(spire, col)

FAMILY_BLOCKS = [
${blockEntries}
]

FAMILY_CHARACTERS = [
${charEntries}
]

def build_family_blocks(col):
    for idx, b in enumerate(FAMILY_BLOCKS):
        btype, loc, sc, rz, rgba = b["type"], b["loc"], b["scale"], b["rot_z"], b["color"]
        if btype in ("roof", "pine", "spire"):
            bpy.ops.mesh.primitive_cone_add(vertices=8 if btype != "roof" else 4, radius1=0.75 * sc, depth=1.3 * sc, location=(loc[0], loc[1], loc[2] + 0.65 * sc), rotation=(0, 0, rz))
        elif btype in ("tower", "windmill", "fountain", "lantern"):
            bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.45 * sc, depth=1.6 * sc, location=(loc[0], loc[1], loc[2] + 0.8 * sc), rotation=(0, 0, rz))
        elif btype in ("sakura", "flowers", "balloon", "crystal"):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.65 * sc, location=(loc[0], loc[1], loc[2] + 0.85 * sc), rotation=(0, 0, rz))
        else:
            bpy.ops.mesh.primitive_cube_add(size=1.0 * sc, location=(loc[0], loc[1], loc[2] + 0.5 * sc), rotation=(0, 0, rz))
        obj = bpy.context.active_object
        obj.name = f"FamilyBlock_{idx+1}_{btype}"
        obj.data.materials.append(make_pbr_mat(f"Mat_Block_{idx+1}", rgba, 0.55, 0.1, 1.2 if btype in ("lantern", "crystal") else 0.0))
        link_only(obj, col)

def build_family_characters(col):
    for idx, ch in enumerate(FAMILY_CHARACTERS):
        lx, ly, lz = ch["loc"]
        m_body = make_pbr_mat(f"Mat_Char_{idx+1}", ch["color"], 0.45, 0.1)
        m_skin = make_pbr_mat("Mat_Skin", (1.0, 0.89, 0.77, 1.0), 0.55)
        bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.26, depth=0.6, location=(lx, ly, lz + 0.72))
        body = bpy.context.active_object
        body.name = f"Char_{ch['archetype']}_{ch['name']}_Body"
        body.data.materials.append(m_body)
        link_only(body, col)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.31, location=(lx, ly, lz + 1.32))
        head = bpy.context.active_object
        head.name = f"Char_{ch['archetype']}_{ch['name']}_Head"
        head.data.materials.append(m_skin)
        link_only(head, col)

clear_existing_dream_island()
col_base = ensure_collection("01_Island_Base")
col_lv = ensure_collection("02_Level_Landmarks")
col_blk = ensure_collection("03_Family_Blocks")
col_chr = ensure_collection("04_Family_Characters")
build_island(col_base)
build_landmarks(col_lv, ${state.unlockedLevel})
build_family_blocks(col_blk)
build_family_characters(col_chr)

bpy.ops.object.light_add(type="SUN", location=(10, -8, 15))
sun = bpy.context.active_object
sun.name = "DreamIsland_Sun"
sun.data.energy = 3.2
sun.rotation_euler = (math.radians(42), math.radians(15), math.radians(32))

bpy.ops.object.camera_add(location=(13.5, -14.5, 11.0), rotation=(math.radians(58), 0, math.radians(42)))
cam = bpy.context.active_object
cam.name = "DreamIsland_Cam"
bpy.context.scene.camera = cam

print("築夢島 3D 場景與家庭角色已在 Blender 建立完成！")
`;
}

export function generateBlenderAddonScript(): string {
  return `# ============================================================================
# 築夢島 · 家庭 3D 積分建模遊戲 — Blender 側邊欄橋接外掛 (Add-on)
# 安裝方式：
#   1. 打開 Blender -> Edit -> Preferences -> Add-ons -> Install...
#   2. 選擇 dream_island_blender_addon.py 並勾選啟用
#   3. 按鍵盤 N 打開右側欄，切換至「築夢島3D」分頁即可一鍵匯入/匯出！
# ============================================================================

bl_info = {
    "name": "築夢島 3D 家庭建模橋接外掛 (Dream Island 3D Bridge)",
    "author": "Dream Island 3D",
    "version": (1, 0, 0),
    "blender": (3, 6, 0),
    "location": "View3D > Sidebar (N) > 築夢島3D",
    "description": "一鍵匯入築夢島網頁匯出的 .glb/.json 場景與角色，並將 Blender 作品匯出回網頁浮空島",
    "category": "Import-Export",
}

import bpy
import json
from bpy_extras.io_utils import ImportHelper, ExportHelper
from bpy.props import StringProperty


class DREAMISLAND_OT_import_glb(bpy.types.Operator, ImportHelper):
    bl_idname = "dreamisland.import_glb"
    bl_label = "匯入築夢島 .glb 場景與角色"
    filename_ext = ".glb"
    filter_glob: StringProperty(default="*.glb;*.gltf", options={'HIDDEN'})

    def execute(self, context):
        bpy.ops.import_scene.gltf(filepath=self.filepath)
        self.report({'INFO'}, f"已匯入築夢島 3D 場景：{self.filepath}")
        return {'FINISHED'}


class DREAMISLAND_OT_import_json(bpy.types.Operator, ImportHelper):
    bl_idname = "dreamisland.import_json"
    bl_label = "匯入築夢島 .json 佈局"
    filename_ext = ".json"
    filter_glob: StringProperty(default="*.json", options={'HIDDEN'})

    def execute(self, context):
        with open(self.filepath, "r", encoding="utf-8") as f:
            data = json.load(f)
        blocks = data.get("sceneBlocks", [])
        col = bpy.data.collections.new("DreamIsland_JSON_Import")
        context.scene.collection.children.link(col)
        for idx, b in enumerate(blocks):
            loc = (float(b.get("x", 0)), -float(b.get("z", 0)), float(b.get("y", 0)) + 0.5)
            sc = float(b.get("scale", 1.0))
            rz = float(b.get("rotY", 0.0))
            bpy.ops.mesh.primitive_cube_add(size=sc, location=loc, rotation=(0, 0, rz))
            obj = context.active_object
            obj.name = f"IslandBlock_{idx+1}_{b.get('blockType', 'cube')}"
            for c in list(obj.users_collection):
                c.objects.unlink(obj)
            col.objects.link(obj)
        self.report({'INFO'}, f"成功從 JSON 建立 {len(blocks)} 個家庭 3D 模型！")
        return {'FINISHED'}


class DREAMISLAND_OT_export_glb(bpy.types.Operator, ExportHelper):
    bl_idname = "dreamisland.export_glb"
    bl_label = "匯出選取模型給築夢島 (.glb)"
    filename_ext = ".glb"
    filter_glob: StringProperty(default="*.glb", options={'HIDDEN'})

    def execute(self, context):
        bpy.ops.export_scene.gltf(
            filepath=self.filepath,
            export_format='GLB',
            use_selection=len(context.selected_objects) > 0,
            export_yup=True,
            export_apply=True,
        )
        self.report({'INFO'}, "已匯出 .glb 模型，回到築夢島網頁即可放上浮空島！")
        return {'FINISHED'}


class DREAMISLAND_PT_panel(bpy.types.Panel):
    bl_label = "築夢島 3D 家庭橋接"
    bl_idname = "DREAMISLAND_PT_panel"
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'UI'
    bl_category = '築夢島3D'

    def draw(self, context):
        layout = self.layout
        layout.label(text="從網頁同步至 Blender：", icon='IMPORT')
        layout.operator("dreamisland.import_glb", icon='MESH_DATA')
        layout.operator("dreamisland.import_json", icon='FILE_TEXT')
        layout.separator()
        layout.label(text="從 Blender 傳回築夢島：", icon='EXPORT')
        layout.operator("dreamisland.export_glb", icon='EXPORT')


classes = (
    DREAMISLAND_OT_import_glb,
    DREAMISLAND_OT_import_json,
    DREAMISLAND_OT_export_glb,
    DREAMISLAND_PT_panel,
)


def register():
    for cls in classes:
        bpy.utils.register_class(cls)


def unregister():
    for cls in reversed(classes):
        bpy.utils.unregister_class(cls)


if __name__ == "__main__":
    register()
`;
}

export function exportSceneJSON(state: FamilyState): void {
  const payload = {
    app: 'DreamIsland3D',
    version: 1,
    familyName: state.name,
    totalPoints: state.totalPoints,
    unlockedLevel: state.unlockedLevel,
    themeMode: state.themeMode,
    exportedAt: new Date().toISOString(),
    members: state.members,
    sceneBlocks: state.sceneBlocks,
  };
  downloadTextFile(
    JSON.stringify(payload, null, 2),
    `dream_island_${state.name}_L${state.unlockedLevel}.json`,
    'application/json;charset=utf-8'
  );
}

export function parseSceneBlocksJSON(rawText: string): SceneBlock[] | null {
  try {
    const parsed = JSON.parse(rawText) as { sceneBlocks?: unknown };
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.sceneBlocks)
        ? parsed.sceneBlocks
        : null;
    if (!list) return null;
    const valid: SceneBlock[] = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      if (typeof rec.blockType !== 'string' || typeof rec.x !== 'number' || typeof rec.z !== 'number') continue;
      valid.push({
        id:
          typeof rec.id === 'string'
            ? rec.id
            : `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        blockType: rec.blockType as SceneBlock['blockType'],
        x: Math.max(-6.4, Math.min(6.4, rec.x)),
        y: typeof rec.y === 'number' ? Math.max(0, Math.min(10, rec.y)) : 0,
        z: Math.max(-6.4, Math.min(6.4, rec.z)),
        rotY: typeof rec.rotY === 'number' ? rec.rotY : 0,
        scale: typeof rec.scale === 'number' ? Math.max(0.4, Math.min(2.5, rec.scale)) : 1,
        colorHex:
          typeof rec.colorHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(rec.colorHex)
            ? rec.colorHex
            : '#f5e6ca',
        label: typeof rec.label === 'string' ? rec.label.slice(0, 32) : '匯入模型',
        createdAtMs: typeof rec.createdAtMs === 'number' ? rec.createdAtMs : Date.now(),
      });
    }
    return valid;
  } catch {
    return null;
  }
}
