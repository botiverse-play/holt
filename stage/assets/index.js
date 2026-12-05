import { _ as rgbToCss, a as EventEmitter, c as Scale, d as WEBGL, f as WEBGPU, g as parseColor, h as packColorAbgr, i as CANVAS, l as Scenes, m as createMatrix2D, n as BLACK_RGB, o as FilterMode, p as WHITE_RGB, r as BlendModes, s as HEX_MASK, t as AUTO, u as TintModes } from "./types-CXsCvp1p.js";
import { _ as CanvasTexture, a as JsonCache, b as TextureManager, c as Scene, d as KeyboardPlugin, f as Pointer, g as SdfPanelBatcher, h as MsdfIconBatcher, i as GameObjectFactory, l as SceneManager, m as PixelAaBatcher, n as Game, o as LoaderPlugin, p as RendererGl, r as GameLoop, s as ScaleManager, t as EngineClock, u as InputPlugin, v as Frame, x as TextureSource, y as Texture } from "./game-CLogYQRV.js";
import { AnimationManager } from "./anims.js";
import { a as openWgpuNativeFfi, c as Camera, i as openDawnWebGpu, n as requestWebGpuDevice, o as requestHeadlessWebGpu, r as unpremultiplyRgbaInPlace, s as Renderer2D, t as RendererWebGpu } from "./renderer-webgpu-B4AvHUEt.js";
import { _ as TileSpriteObject, a as DisplayObject, c as ImageObject, d as NineSliceObject, f as PanelObject, g as TextObject, h as SpriteObject, i as DisplayList, l as InstancedBatchObject, m as ShapeBatchObject, n as Container, o as DrawStreamObject, p as RectangleObject, r as CustomPassObject, s as Graphics, t as BlitterObject, u as MsdfIconObject } from "./display-BRI7pX7g.js";
import { ActionMap, RollbackSession, StageKernel, createCameraDirector, createInputRecorder, createInputReplay, createInputTimeline, createRollbackSession } from "./kernel.js";
import { LocomotionFeel } from "./particles.js";
import { buildSceneDigest, sanitizeTrackToken } from "./trace.js";
import { computeFlexLayout, computeWrapLayout, flattenFlexTree, mountFlexUi, resolvePadding } from "./flex.js";
import { Easings, TweenManager } from "./tween.js";
import { ScriptScheduler } from "./coroutine.js";
import { VirtualJoystick, clampJoystickOrigin, computeJoystickVector, isInJoystickZone, pullJoystickOrigin, quantizeJoystickDpad } from "./joystick.js";
import { SURFACE_BAND, computeSurfaceDomZ, createSurfaceTree, resolveSurfacePriority, surfacePriorityToDomZ } from "./surfaces.js";
import { computeSubtitleCues, decodeWavMonoPcm, extractRmsEnvelope, measureSubtitleUnits, mountSubtitleOverlay, segmentSubtitleClauses } from "./subtitles.js";
// src/index.ts
const Stage2D = {
	AUTO: 0,
	CANVAS: 1,
	WEBGL: 2,
	WEBGPU: 3,
	BlendModes,
	TintModes,
	Scale,
	Scenes,
	Game,
	Scene,
	Textures: {
		FilterMode,
		Texture,
		CanvasTexture,
		Frame,
		TextureManager
	},
	Cameras: { Scene2D: { Camera } },
	GameObjects: {
		GameObject: DisplayObject,
		Image: ImageObject,
		Sprite: SpriteObject,
		MsdfIcon: MsdfIconObject,
		NineSlice: NineSliceObject,
		Panel: PanelObject,
		TileSprite: TileSpriteObject,
		Rectangle: RectangleObject,
		Text: TextObject,
		Graphics,
		Blitter: BlitterObject,
		InstancedBatch: InstancedBatchObject,
		ShapeBatch: ShapeBatchObject,
		Container,
		CustomPass: CustomPassObject
	},
	Loader: { LoaderPlugin },
	Display: { Canvas: { CanvasPool: { enableSmoothing() {} } } }
};
const Stage = Stage2D;
export { AUTO, ActionMap, AnimationManager, BLACK_RGB, BlendModes, BlitterObject, CANVAS, Camera, CanvasTexture, Container, CustomPassObject, DisplayList, DisplayObject, DrawStreamObject, Easings, EngineClock, EventEmitter, FilterMode, Frame, Game, GameLoop, GameObjectFactory, Graphics, HEX_MASK, ImageObject, InputPlugin, InstancedBatchObject, JsonCache, KeyboardPlugin, LoaderPlugin, LocomotionFeel, MsdfIconBatcher, MsdfIconObject, NineSliceObject, PanelObject, PixelAaBatcher, Pointer, RectangleObject, Renderer2D, RendererGl, RendererWebGpu, RollbackSession, SURFACE_BAND, Scale, ScaleManager, Scene, SceneManager, Scenes, ScriptScheduler, SdfPanelBatcher, ShapeBatchObject, SpriteObject, Stage, Stage as default, Stage2D, StageKernel, TextObject, Texture, TextureManager, TextureSource, TileSpriteObject, TintModes, TweenManager, VirtualJoystick, WEBGL, WEBGPU, WHITE_RGB, buildSceneDigest, clampJoystickOrigin, computeFlexLayout, computeJoystickVector, computeSubtitleCues, computeSurfaceDomZ, computeWrapLayout, createCameraDirector, createInputRecorder, createInputReplay, createInputTimeline, createMatrix2D, createRollbackSession, createSurfaceTree, decodeWavMonoPcm, extractRmsEnvelope, flattenFlexTree, isInJoystickZone, measureSubtitleUnits, mountFlexUi, mountSubtitleOverlay, openDawnWebGpu, openWgpuNativeFfi, packColorAbgr, parseColor, pullJoystickOrigin, quantizeJoystickDpad, requestHeadlessWebGpu, requestWebGpuDevice, resolvePadding, resolveSurfacePriority, rgbToCss, sanitizeTrackToken, segmentSubtitleClauses, surfacePriorityToDomZ, unpremultiplyRgbaInPlace };
