// Copyright Epic Games, Inc. All Rights Reserved.

#include "VR/VRGameMode.h"
#include "VR/VRPawn.h"

AVRGameMode::AVRGameMode()
{
	DefaultPawnClass = AVRPawn::StaticClass();
}
